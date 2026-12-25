import { describe, expect, it } from 'vitest'
import { resolveRouting } from '../shared/departments.ts'
import type { AnalyzeData } from '../shared/types.ts'
import {
  clearInput,
  clearResult,
  INPUT_STORAGE_KEY,
  loadInput,
  loadResult,
  RESULT_STORAGE_KEY,
  resolveResultState,
  resultRouteState,
  saveInput,
  saveResult,
  serializeOutcome,
  STORAGE_VERSION,
  withOutcomeComplaint,
  type StoredAiOutcome,
  type StoredManualOutcome,
} from '../src/features/report/result-storage.ts'
import type { StorageLike } from '../src/lib/storage.ts'

class MemoryStorage implements StorageLike {
  private readonly map = new Map<string, string>()
  failWrites = false
  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null
  }
  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error('quota')
    this.map.set(key, value)
  }
  removeItem(key: string): void {
    this.map.delete(key)
  }
  raw(key: string): string | null {
    return this.getItem(key)
  }
}

class FailingStorage implements StorageLike {
  getItem(): string | null {
    throw new Error('blocked')
  }
  setItem(): void {
    throw new Error('quota')
  }
  removeItem(): void {
    throw new Error('blocked')
  }
}

function makeAiOutcome(id = 'ai-1'): StoredAiOutcome {
  const data: AnalyzeData = {
    analysis: {
      categoryKey: 'drainage',
      issueSummary: 'A drain has been overflowing.',
      severity: 'medium',
      safetyRisk: null,
      imageUsable: true,
      confidence: 'medium',
      missingInformation: [],
    },
    complaint: {
      title: 'Overflowing drain',
      body: 'The drain has been overflowing for four days.',
      requestedAction: 'Please clear the drain.',
    },
    routing: resolveRouting('drainage', 'nashik', 'en'),
  }
  return {
    version: STORAGE_VERSION,
    kind: 'ai',
    id,
    input: {
      description: 'The drain has been overflowing for four days.',
      locale: 'en',
      cityKey: 'nashik',
      categoryKey: 'drainage',
    },
    data,
    editedByUser: false,
    createdAt: '2026-12-22T10:00:00.000Z',
  }
}

function makeManualOutcome(): StoredManualOutcome {
  return {
    version: STORAGE_VERSION,
    kind: 'manual',
    id: 'manual-1',
    input: {
      description: 'Garbage has not been collected for a week.',
      locale: 'mr',
      cityKey: 'other',
      categoryKey: 'solid_waste',
    },
    routing: resolveRouting('solid_waste', 'other', 'mr'),
    complaint: {
      title: 'तक्रार: कचरा आणि घनकचरा',
      body: 'विषय: कचरा आणि घनकचरा बद्दल तक्रार.\n\nGarbage has not been collected for a week.',
      requestedAction: 'कृपया तपासणी करा.',
    },
    editedByUser: false,
    createdAt: '2026-12-22T10:05:00.000Z',
  }
}

describe('session result storage', () => {
  it('round-trips AI and manual outcomes and ignores corrupt data', () => {
    const storage = new MemoryStorage()
    const ai = makeAiOutcome()
    expect(saveResult(ai, storage)).toBe(true)
    expect(loadResult(storage)).toEqual(ai)

    const manual = makeManualOutcome()
    expect(saveResult(manual, storage)).toBe(true)
    expect(loadResult(storage)).toEqual(manual)

    storage.setItem(RESULT_STORAGE_KEY, '{not json')
    expect(loadResult(storage)).toBeNull()

    storage.setItem(RESULT_STORAGE_KEY, JSON.stringify({ ...ai, version: 1 }))
    expect(loadResult(storage)).toBeNull()

    storage.setItem(RESULT_STORAGE_KEY, JSON.stringify({ ...manual, kind: 'ai' }))
    expect(loadResult(storage)).toBeNull()

    clearResult(storage)
    expect(storage.getItem(RESULT_STORAGE_KEY)).toBeNull()
  })

  it('saves and restores only the form draft fields, never consent', () => {
    const storage = new MemoryStorage()
    expect(
      saveInput(
        { description: 'Typed draft text', cityKey: 'nashik', categoryKey: 'roads' },
        storage,
      ),
    ).toBe(true)
    expect(loadInput(storage)).toEqual({
      description: 'Typed draft text',
      cityKey: 'nashik',
      categoryKey: 'roads',
    })
    const raw = storage.raw(INPUT_STORAGE_KEY) ?? ''
    expect(raw).toContain('Typed draft text')
    expect(raw.toLowerCase()).not.toContain('consent')

    // Old or malformed drafts are ignored safely.
    storage.setItem(INPUT_STORAGE_KEY, JSON.stringify({ description: 'old', cityKey: 'nashik' }))
    expect(loadInput(storage)).toBeNull()

    storage.setItem(INPUT_STORAGE_KEY, JSON.stringify({ version: 2, description: 5 }))
    expect(loadInput(storage)).toBeNull()

    clearInput(storage)
    expect(storage.getItem(INPUT_STORAGE_KEY)).toBeNull()
  })

  it('sanitizes unknown city and category values on save', () => {
    const storage = new MemoryStorage()
    saveInput(
      {
        description: 'Some text',
        cityKey: 'pune' as never,
        categoryKey: 'electricity' as never,
      },
      storage,
    )
    expect(loadInput(storage)).toEqual({
      description: 'Some text',
      cityKey: 'other',
      categoryKey: 'other',
    })
  })

  it('handles blocked or failing storage without throwing', () => {
    const failing = new FailingStorage()
    expect(saveResult(makeAiOutcome(), failing)).toBe(false)
    expect(loadResult(failing)).toBeNull()
    expect(saveInput({ description: 'x', cityKey: 'other', categoryKey: 'other' }, failing)).toBe(
      false,
    )
    expect(loadInput(failing)).toBeNull()
    expect(() => clearResult(failing)).not.toThrow()
    expect(() => clearInput(failing)).not.toThrow()

    expect(saveResult(makeAiOutcome(), null)).toBe(false)
    expect(loadResult(null)).toBeNull()
    expect(loadInput(null)).toBeNull()
  })

  it('persists no AI provider metadata and rejects old versioned records safely', () => {
    const storage = new MemoryStorage()
    const contaminated = {
      ...makeAiOutcome(),
      meta: {
        requestId: 'req-1',
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        promptVersion: 'analyze-issue@1',
        aiGenerated: true,
        lintActions: ['trimmed'],
        categoryCorrected: true,
        durationMs: 900,
      },
      requestId: 'req-1',
      provider: 'gemini',
    } as unknown as StoredAiOutcome

    expect(saveResult(contaminated, storage)).toBe(true)
    const raw = storage.raw(RESULT_STORAGE_KEY) ?? ''
    for (const field of [
      'meta',
      'requestId',
      'provider',
      'model',
      'promptVersion',
      'lintActions',
      'categoryCorrected',
      'durationMs',
    ]) {
      expect(raw).not.toContain(field)
    }
    expect(serializeOutcome(contaminated)).not.toHaveProperty('meta')

    storage.setItem(
      RESULT_STORAGE_KEY,
      JSON.stringify({
        ...makeAiOutcome(),
        version: 2,
        meta: { requestId: 'old-req', provider: 'gemini', aiGenerated: true },
      }),
    )
    expect(loadResult(storage)).toBeNull()
  })

  it('prefers a fresh routed outcome over an older stored result with a different id', () => {
    const storage = new MemoryStorage()
    const older = makeAiOutcome('older-1')
    expect(saveResult(older, storage)).toBe(true)

    const fresh = makeAiOutcome('fresh-2')
    const resolved = resolveResultState(fresh, storage)
    expect(resolved).toEqual({ outcome: fresh, persistenceFailed: false })
    expect(loadResult(storage)?.id).toBe('fresh-2')
  })

  it('keeps a fresh routed outcome visible when persistence fails over an older stored result', () => {
    const storage = new MemoryStorage()
    const older = makeAiOutcome('older-1')
    expect(saveResult(older, storage)).toBe(true)
    storage.failWrites = true

    const fresh = makeAiOutcome('fresh-2')
    const resolved = resolveResultState(resultRouteState(fresh, false), storage)
    expect(resolved).toEqual({ outcome: fresh, persistenceFailed: true })
    expect(loadResult(storage)?.id).toBe('older-1')

    // Plain fresh router state with a failing write still reports the failure.
    const plain = resolveResultState(fresh, storage)
    expect(plain).toEqual({ outcome: fresh, persistenceFailed: true })
  })

  it('reports failure and does not fall back to an older result when edits cannot be stored', () => {
    const storage = new MemoryStorage()
    const older = makeAiOutcome('older-1')
    expect(saveResult(older, storage)).toBe(true)
    storage.failWrites = true

    const fresh = makeAiOutcome('fresh-2')
    const edited = withOutcomeComplaint(fresh, {
      title: 'Edited title',
      body: 'Edited body',
      requestedAction: 'Edited action',
    })
    expect(edited.editedByUser).toBe(true)
    expect(saveResult(edited, storage)).toBe(false)

    const resolved = resolveResultState(edited, storage)
    expect(resolved.outcome).toEqual(edited)
    expect(resolved.persistenceFailed).toBe(true)

    const unavailable = resolveResultState(edited, null)
    expect(unavailable).toEqual({ outcome: edited, persistenceFailed: true })
  })

  it('persists normal edits across refresh and only preserves stored edits for the same id', () => {
    const storage = new MemoryStorage()
    const initial = makeAiOutcome('ai-1')
    expect(saveResult(initial, storage)).toBe(true)

    const edited = withOutcomeComplaint(initial, {
      title: 'Edited title',
      body: 'Edited body',
      requestedAction: 'Edited action',
    })
    expect(saveResult(edited, storage)).toBe(true)

    // Refresh without router state loads the edited stored outcome.
    expect(resolveResultState(undefined, storage)).toEqual({
      outcome: edited,
      persistenceFailed: false,
    })

    // A stale router state with the same id does not overwrite stored edits.
    expect(resolveResultState(initial, storage)).toEqual({
      outcome: edited,
      persistenceFailed: false,
    })

    // A different routed id still wins over the stored record.
    const other = makeAiOutcome('ai-2')
    expect(resolveResultState(other, storage).outcome?.id).toBe('ai-2')
  })
})
