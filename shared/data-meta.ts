/**
 * Tiny metadata module kept separate from `departments.ts` so the browser
 * bundle can show provenance dates without pulling in the whole routing table.
 */

/** ISO date on which every source URL in the routing table was last checked. */
export const DATA_LAST_VERIFIED = '2026-12-22'

/** Honest flag surfaced in the UI footer until a native speaker reviews the copy. */
export const TRANSLATIONS_REVIEWED = false
