/**
 * Local complaint history. `localStorage` only, versioned, capped at 20
 * records. Stores text and metadata snapshots only; never consent, images,
 * data URLs, base64 or secrets.
 */

import { isIsoDateString, isRecord } from '../../lib/guards.ts'
import { getLocalStorage, type StorageLike } from '../../lib/storage.ts'
import {
  isStoredOutcome,
  serializeOutcome,
  type StoredOutcome,
} from '../report/result-storage.ts'

export const HISTORY_STORAGE_KEY = 'civicsathi:v1:history'
export const HISTORY_VERSION = 1
export const HISTORY_LIMIT = 20

export interface HistoryItem {
  id: string
  savedAt: string
  outcome: StoredOutcome
}

export type HistoryLoadError = 'unavailable' | 'corrupt'
export interface HistoryLoadResult {
  items: HistoryItem[]
  error: HistoryLoadError | null
}

export type HistoryWriteError = 'unavailable' | 'quota' | 'invalid'
export type HistoryWriteResult =
  | { ok: true; items: HistoryItem[] }
  | { ok: false; error: HistoryWriteError; items: HistoryItem[] }

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  return storage === undefined ? getLocalStorage() : storage
}

export function isHistoryItem(value: unknown): value is HistoryItem {
  if (!isRecord(value)) return false
  if (typeof value.id !== 'string' || value.id.length === 0) return false
  if (!isIsoDateString(value.savedAt)) return false
  if (!isStoredOutcome(value.outcome)) return false
  return value.outcome.id === value.id
}

export function loadHistory(storage?: StorageLike | null): HistoryLoadResult {
  const store = resolveStorage(storage)
  if (!store) return { items: [], error: 'unavailable' }

  let raw: string | null
  try {
    raw = store.getItem(HISTORY_STORAGE_KEY)
  } catch {
    return { items: [], error: 'unavailable' }
  }
  if (!raw) return { items: [], error: null }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { items: [], error: 'corrupt' }
  }

  if (!isRecord(parsed) || parsed.version !== HISTORY_VERSION || !Array.isArray(parsed.items)) {
    return { items: [], error: 'corrupt' }
  }

  const items: HistoryItem[] = []
  let dropped = false
  for (const entry of parsed.items) {
    if (isHistoryItem(entry)) {
      const normalized: HistoryItem = {
        ...entry,
        outcome: serializeOutcome(entry.outcome),
      }
      if (items.length < HISTORY_LIMIT) items.push(normalized)
      else dropped = true
    } else {
      dropped = true
    }
  }
  return { items, error: dropped ? 'corrupt' : null }
}

function persist(items: HistoryItem[], store: StorageLike): HistoryWriteResult {
  const canonical = items.map((item) => ({
    ...item,
    outcome: serializeOutcome(item.outcome),
  }))
  try {
    store.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: HISTORY_VERSION, items: canonical }))
    return { ok: true, items: canonical }
  } catch {
    return { ok: false, error: 'quota', items }
  }
}

/** Add or update (by outcome id) and keep the newest 20 records. */
export function saveOutcomeToHistory(
  outcome: StoredOutcome,
  storage?: StorageLike | null,
  now: string = new Date().toISOString(),
): HistoryWriteResult {
  const store = resolveStorage(storage)
  if (!store) return { ok: false, error: 'unavailable', items: [] }
  if (!isStoredOutcome(outcome)) return { ok: false, error: 'invalid', items: [] }

  const loaded = loadHistory(store)
  if (loaded.error === 'unavailable') return { ok: false, error: 'unavailable', items: [] }

  const item: HistoryItem = { id: outcome.id, savedAt: now, outcome }
  const rest = loaded.items.filter((entry) => entry.id !== outcome.id)
  const items = [item, ...rest].slice(0, HISTORY_LIMIT)
  const written = persist(items, store)
  return written.ok ? written : { ok: false, error: written.error, items: loaded.items }
}

export function deleteHistoryItem(
  id: string,
  storage?: StorageLike | null,
): HistoryWriteResult {
  const store = resolveStorage(storage)
  if (!store) return { ok: false, error: 'unavailable', items: [] }

  const loaded = loadHistory(store)
  if (loaded.error === 'unavailable') return { ok: false, error: 'unavailable', items: [] }

  const items = loaded.items.filter((entry) => entry.id !== id)
  const written = persist(items, store)
  return written.ok ? written : { ok: false, error: written.error, items: loaded.items }
}

export function clearHistory(storage?: StorageLike | null): HistoryWriteResult {
  const store = resolveStorage(storage)
  if (!store) return { ok: false, error: 'unavailable', items: [] }
  try {
    store.removeItem(HISTORY_STORAGE_KEY)
    return { ok: true, items: [] }
  } catch {
    return { ok: false, error: 'quota', items: [] }
  }
}
