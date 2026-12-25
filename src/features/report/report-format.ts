import type { ComplaintDraft } from '../../../shared/types.ts'
import type { MessageKey } from '../../i18n/messages.ts'

export type ProvenanceKind = 'ai' | 'ai-edited' | 'manual'

export const PROVENANCE_MESSAGE_KEYS: Record<ProvenanceKind, MessageKey> = {
  ai: 'result.aiTag',
  'ai-edited': 'result.aiEditedTag',
  manual: 'result.manualTag',
}

/** Truthful provenance: AI text stays AI even after edits; manual never becomes AI. */
export function provenanceKind(kind: 'ai' | 'manual', editedByUser: boolean): ProvenanceKind {
  if (kind === 'manual') return 'manual'
  return editedByUser ? 'ai-edited' : 'ai'
}

/** Text copied/printed from the current (possibly edited) complaint draft. */
export function buildComplaintText(complaint: ComplaintDraft): string {
  return `${complaint.title}\n\n${complaint.body}\n\n${complaint.requestedAction}`
}
