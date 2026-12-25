import { describe, expect, it } from 'vitest'
import { resolveRouting } from '../shared/departments.ts'
import { buildManualOutcome } from '../src/features/report/manual-template.ts'
import { STORAGE_VERSION, type StoredOutcome } from '../src/features/report/result-storage.ts'
import {
  clearHistory,
  deleteHistoryItem,
  HISTORY_LIMIT,
  HISTORY_STORAGE_KEY,
  isHistoryItem,
  loadHistory,
  saveOutcomeToHistory,
} from '../src/features/history/history-storage.ts'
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

function makeAiOutcome(id: string): StoredOutcome {
  return {
    version: STORAGE_VERSION,
    kind: 'ai',
    id,
    input: {
      description: 'The drain has been overflowing for four days near the school.',
      locale: 'en',
      cityKey: 'nashik',
      categoryKey: 'drainage',
    },
    data: {
      analysis: {
        categoryKey: 'drainage',
        issueSummary: 'Drain overflow near a school.',
        severity: 'high',
        safetyRisk: null,
        imageUsable: true,
        confidence: 'high',
        missingInformation: [],
      },
      complaint: {
        title: `Drain complaint ${id}`,
        body: 'The drain has been overflowing for four days.',
        requestedAction: 'Please clear the drain.',
      },
      routing: resolveRouting('drainage', 'nashik', 'en'),
    },
    editedByUser: false,
    createdAt: '2026-12-22T10:00:00.000Z',
  }
}

describe('local history storage', () => {
  it('saves newest first and updates the same outcome without duplicates', () => {
    const storage = new MemoryStorage()
    const first = saveOutcomeToHistory(makeAiOutcome('one'), storage, '2026-12-22T10:00:00.000Z')
    expect(first.ok).toBe(true)

    const manual = buildManualOutcome(
      {
        description: 'Garbage has not been collected for a week.',
        locale: 'en',
        cityKey: 'other',
        categoryKey: 'solid_waste',
      },
      { id: 'two', now: '2026-12-22T10:01:00.000Z' },
    )
    const second = saveOutcomeToHistory(manual, storage, '2026-12-22T10:02:00.000Z')
    expect(second.ok).toBe(true)

    const loaded = loadHistory(storage)
    expect(loaded.error).toBeNull()
    expect(loaded.items.map((item) => item.id)).toEqual(['two', 'one'])
    expect(loaded.items[0].outcome.kind).toBe('manual')

    const updated = {
      ...manual,
      editedByUser: true,
      complaint: { ...manual.complaint, title: 'Edited manual title' },
    }
    const third = saveOutcomeToHistory(updated, storage, '2026-12-22T10:03:00.000Z')
    expect(third.ok).toBe(true)
    const reloaded = loadHistory(storage)
    expect(reloaded.items.map((item) => item.id)).toEqual(['two', 'one'])
    expect(reloaded.items[0].savedAt).toBe('2026-12-22T10:03:00.000Z')
    expect(reloaded.items[0].outcome.editedByUser).toBe(true)
  })

  it('caps history at 20 records and drops the oldest', () => {
    const storage = new MemoryStorage()
    for (let index = 0; index < HISTORY_LIMIT + 3; index += 1) {
      const result = saveOutcomeToHistory(
        makeAiOutcome(`item-${index}`),
        storage,
        `2026-12-22T10:${String(index).padStart(2, '0')}:00.000Z`,
      )
      expect(result.ok).toBe(true)
    }
    const loaded = loadHistory(storage)
    expect(loaded.items).toHaveLength(HISTORY_LIMIT)
    expect(loaded.items[0].id).toBe(`item-${HISTORY_LIMIT + 2}`)
    expect(loaded.items[HISTORY_LIMIT - 1].id).toBe('item-3')
  })

  it('deletes one item and clears all history', () => {
    const storage = new MemoryStorage()
    saveOutcomeToHistory(makeAiOutcome('one'), storage)
    saveOutcomeToHistory(makeAiOutcome('two'), storage)

    const deleted = deleteHistoryItem('one', storage)
    expect(deleted.ok).toBe(true)
    expect(loadHistory(storage).items.map((item) => item.id)).toEqual(['two'])

    const cleared = clearHistory(storage)
    expect(cleared.ok).toBe(true)
    expect(loadHistory(storage)).toEqual({ items: [], error: null })
    expect(storage.raw(HISTORY_STORAGE_KEY)).toBeNull()
  })

  it('handles corrupt data, wrong versions and skipped entries', () => {
    const storage = new MemoryStorage()
    storage.setItem(HISTORY_STORAGE_KEY, '{broken')
    expect(loadHistory(storage)).toEqual({ items: [], error: 'corrupt' })

    storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: 99, items: [] }))
    expect(loadHistory(storage)).toEqual({ items: [], error: 'corrupt' })

    storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, items: 'nope' }))
    expect(loadHistory(storage)).toEqual({ items: [], error: 'corrupt' })

    const good = { id: 'one', savedAt: '2026-12-22T10:00:00.000Z', outcome: makeAiOutcome('one') }
    const badId = { ...good, id: 'different' }
    storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, items: [good, badId, null] }))
    const loaded = loadHistory(storage)
    expect(loaded.items).toHaveLength(1)
    expect(loaded.items[0].id).toBe('one')
    expect(loaded.error).toBe('corrupt')

    expect(isHistoryItem(good)).toBe(true)
    expect(isHistoryItem(badId)).toBe(false)
  })

  it('surfaces storage failures and keeps existing items', () => {
    expect(loadHistory(null)).toEqual({ items: [], error: 'unavailable' })
    expect(saveOutcomeToHistory(makeAiOutcome('one'), null).ok).toBe(false)
    expect(deleteHistoryItem('one', null).ok).toBe(false)
    expect(clearHistory(null).ok).toBe(false)

    const storage = new MemoryStorage()
    saveOutcomeToHistory(makeAiOutcome('one'), storage)
    storage.failWrites = true

    const write = saveOutcomeToHistory(makeAiOutcome('two'), storage)
    expect(write.ok).toBe(false)
    if (!write.ok) {
      expect(write.error).toBe('quota')
      expect(write.items.map((item) => item.id)).toEqual(['one'])
    }

    const remove = deleteHistoryItem('one', storage)
    expect(remove.ok).toBe(false)
    if (!remove.ok) expect(remove.items.map((item) => item.id)).toEqual(['one'])
  })

  it('rejects invalid outcomes and stores no consent, image or base64 data', () => {
    const storage = new MemoryStorage()
    const invalid = saveOutcomeToHistory({ kind: 'manual' } as never, storage)
    expect(invalid.ok).toBe(false)
    if (!invalid.ok) expect(invalid.error).toBe('invalid')

    const contaminated = {
      ...makeAiOutcome('one'),
      meta: {
        requestId: 'req-1',
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        promptVersion: 'analyze-issue@1',
        aiGenerated: true,
        lintActions: [],
        categoryCorrected: false,
        durationMs: 100,
      },
    } as unknown as StoredOutcome
    expect(saveOutcomeToHistory(contaminated, storage).ok).toBe(true)
    const raw = storage.raw(HISTORY_STORAGE_KEY) ?? ''
    expect(raw).not.toContain('"meta"')
    for (const field of [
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
    expect(raw).not.toContain('consent')
    expect(raw).not.toContain('base64')
    expect(raw).not.toContain('data:image')
  })

  it('drops older versioned outcomes instead of loading provider metadata records', () => {
    const storage = new MemoryStorage()
    const oldOutcome = {
      ...makeAiOutcome('one'),
      version: 2,
      meta: { requestId: 'old', provider: 'gemini', aiGenerated: true },
    }
    storage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        items: [{ id: 'one', savedAt: '2026-12-22T10:00:00.000Z', outcome: oldOutcome }],
      }),
    )
    expect(loadHistory(storage)).toEqual({ items: [], error: 'corrupt' })
  })
})
