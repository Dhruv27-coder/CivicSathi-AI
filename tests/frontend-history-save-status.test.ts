import { describe, expect, it } from 'vitest'
import { resolveRouting } from '../shared/departments.ts'
import type { AnalyzeData } from '../shared/types.ts'
import { loadHistory, saveOutcomeToHistory } from '../src/features/history/history-storage.ts'
import {
  historySaveState,
  savedHistorySignature,
} from '../src/features/report/history-save-status.ts'
import { buildComplaintText } from '../src/features/report/report-format.ts'
import {
  getOutcomeComplaint,
  loadResult,
  resolveResultState,
  saveResult,
  serializeOutcome,
  STORAGE_VERSION,
  withOutcomeComplaint,
  type StoredAiOutcome,
} from '../src/features/report/result-storage.ts'
import type { StorageLike } from '../src/lib/storage.ts'

class MemoryStorage implements StorageLike {
  private readonly map = new Map<string, string>()
  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value)
  }
  removeItem(key: string): void {
    this.map.delete(key)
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
    createdAt: '2026-12-23T10:00:00.000Z',
  }
}

describe('history save status', () => {
  it('reports not saved, saved, and unsaved changes for the current draft text', () => {
    const current = 'Title\n\nBody\n\nAction'
    expect(historySaveState(null, current)).toBe('not-saved')
    expect(historySaveState(current, current)).toBe('saved')
    expect(historySaveState(current, `${current}\nEdited`)).toBe('unsaved-changes')
  })

  it('leaves the saved state immediately after editing and returns after saving again', () => {
    const resultStorage = new MemoryStorage()
    const historyStorage = new MemoryStorage()
    const initial = makeAiOutcome()
    const originalText = buildComplaintText(getOutcomeComplaint(initial))

    expect(saveOutcomeToHistory(initial, historyStorage, '2026-12-23T10:00:00.000Z').ok).toBe(true)
    expect(saveResult(initial, resultStorage)).toBe(true)

    const originalItems = loadHistory(historyStorage).items
    const initialSignature = savedHistorySignature(originalItems, initial)
    expect(initialSignature).toBe(originalText)
    expect(historySaveState(initialSignature, originalText)).toBe('saved')

    const editedComplaint = {
      title: 'Edited drain title',
      body: 'Edited body with more detail.',
      requestedAction: 'Please inspect and clear the drain.',
    }
    const edited = withOutcomeComplaint(initial, editedComplaint)
    const editedText = buildComplaintText(getOutcomeComplaint(edited))

    // Editing persists the result draft but must not mark it saved to history.
    expect(saveResult(edited, resultStorage)).toBe(true)
    const editedSignature = savedHistorySignature(loadHistory(historyStorage).items, edited)
    expect(editedSignature).toBe(originalText)
    expect(historySaveState(editedSignature, editedText)).toBe('unsaved-changes')

    // A refresh restores the edited draft (no lost edits) and still says unsaved.
    const refreshed = resolveResultState(undefined, resultStorage)
    expect(refreshed.persistenceFailed).toBe(false)
    expect(refreshed.outcome).toEqual(edited)
    expect(loadResult(resultStorage)).toEqual(serializeOutcome(edited))
    const refreshedSignature = savedHistorySignature(
      loadHistory(historyStorage).items,
      refreshed.outcome as StoredAiOutcome,
    )
    expect(
      historySaveState(
        refreshedSignature,
        buildComplaintText(getOutcomeComplaint(refreshed.outcome as StoredAiOutcome)),
      ),
    ).toBe('unsaved-changes')

    // Saving the edited draft to history restores the saved state.
    expect(saveOutcomeToHistory(edited, historyStorage, '2026-12-23T10:05:00.000Z').ok).toBe(true)
    const savedSignature = savedHistorySignature(loadHistory(historyStorage).items, edited)
    expect(savedSignature).toBe(editedText)
    expect(historySaveState(savedSignature, editedText)).toBe('saved')
  })

  it('ignores history records with other ids and drafts that were never saved', () => {
    const storage = new MemoryStorage()
    const saved = makeAiOutcome('ai-1')
    const unsaved = makeAiOutcome('ai-2')
    expect(saveOutcomeToHistory(saved, storage, '2026-12-23T10:00:00.000Z').ok).toBe(true)

    const items = loadHistory(storage).items
    expect(savedHistorySignature(items, unsaved)).toBeNull()
    expect(savedHistorySignature([], saved)).toBeNull()
  })
})
