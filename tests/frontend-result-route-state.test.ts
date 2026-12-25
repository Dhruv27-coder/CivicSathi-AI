import { describe, expect, it } from 'vitest'
import { resolveRouting } from '../shared/departments.ts'
import type { AnalyzeData } from '../shared/types.ts'
import {
  resolveResultState,
  resultRouteState,
  routeRequestsPrint,
  saveResult,
  STORAGE_VERSION,
  type StoredAiOutcome,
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
}

function makeAiOutcome(id: string): StoredAiOutcome {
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
      title: `Complaint ${id}`,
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
    createdAt: '2026-12-23T10:00:00.000Z',
  }
}

describe('history open vs open-and-print route intent', () => {
  it('keeps a plain open request free of print intent', () => {
    const outcome = makeAiOutcome('ai-open')
    const state = resultRouteState(outcome, true, { print: false })

    expect(state).toEqual(outcome)
    expect(routeRequestsPrint(state)).toBe(false)
    expect(resultRouteState(outcome, true)).toEqual(outcome)
    expect(routeRequestsPrint(resultRouteState(outcome, true))).toBe(false)
  })

  it('marks open-and-print state explicitly and resolves it like a normal outcome', () => {
    const outcome = makeAiOutcome('ai-print')
    const storage = new MemoryStorage()
    const state = resultRouteState(outcome, true, { print: true })

    expect(routeRequestsPrint(state)).toBe(true)
    expect(resolveResultState(state, storage)).toEqual({
      outcome,
      persistenceFailed: false,
    })
    expect(saveResult(outcome, storage)).toBe(true)
  })

  it('keeps print intent and the selected record when persistence fails', () => {
    const outcome = makeAiOutcome('ai-print')
    const storage = new MemoryStorage()
    storage.failWrites = true
    const state = resultRouteState(outcome, false, { print: true })

    expect(routeRequestsPrint(state)).toBe(true)
    expect(resolveResultState(state, storage)).toEqual({
      outcome,
      persistenceFailed: true,
    })
  })

  it('does not treat unrelated or malformed route state as a print request', () => {
    const outcome = makeAiOutcome('ai-open')
    expect(routeRequestsPrint(undefined)).toBe(false)
    expect(routeRequestsPrint(null)).toBe(false)
    expect(routeRequestsPrint(outcome)).toBe(false)
    expect(routeRequestsPrint({ outcome, persistenceFailed: true })).toBe(false)
    expect(routeRequestsPrint({ outcome, print: 'true' })).toBe(false)
    expect(routeRequestsPrint({ outcome, print: 1 })).toBe(false)
    expect(routeRequestsPrint({ print: true })).toBe(false)
  })
})
