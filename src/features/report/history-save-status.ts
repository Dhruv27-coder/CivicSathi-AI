import type { HistoryItem } from '../history/history-storage.ts'
import { buildComplaintText } from './report-format.ts'
import { getOutcomeComplaint, type StoredOutcome } from './result-storage.ts'

export type HistorySaveState = 'not-saved' | 'saved' | 'unsaved-changes'

/**
 * Compare the last saved history snapshot with the text currently on screen.
 * Never treat local result-draft persistence as "saved to history".
 */
export function historySaveState(
  savedSignature: string | null,
  currentComplaintText: string,
): HistorySaveState {
  if (savedSignature === null) return 'not-saved'
  return savedSignature === currentComplaintText ? 'saved' : 'unsaved-changes'
}

/** Snapshot text of the matching saved history record, or null when unsaved. */
export function savedHistorySignature(
  items: readonly HistoryItem[],
  outcome: StoredOutcome,
): string | null {
  const existing = items.find((item) => item.id === outcome.id)
  return existing ? buildComplaintText(getOutcomeComplaint(existing.outcome)) : null
}
