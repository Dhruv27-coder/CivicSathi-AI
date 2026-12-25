/**
 * Tab-local hand-off between the form, the result page and the history page.
 *
 * Everything here lives in `sessionStorage` only. Consent is never stored.
 * Shapes are versioned and checked strictly before use.
 */

import { isCategoryKey } from '../../../shared/departments.ts'
import type {
  AnalysisResult,
  AnalyzeData,
  CategoryKey,
  CityKey,
  ComplaintDraft,
  Locale,
  Routing,
} from '../../../shared/types.ts'
import { CONFIDENCES, SEVERITIES } from '../../../shared/types.ts'
import {
  isCityKey,
  isHttpUrl,
  isIsoDateString,
  isLocale,
  isRecord,
  isStringArray,
  isStringOrNull,
} from '../../lib/guards.ts'
import { getSessionStorage, type StorageLike } from '../../lib/storage.ts'

export const RESULT_STORAGE_KEY = 'civicsathi.result'
export const INPUT_STORAGE_KEY = 'civicsathi.lastInput'
/** Version 3 drops persisted AI provider metadata from earlier records. */
export const STORAGE_VERSION = 3

export interface FormDraft {
  description: string
  cityKey: CityKey
  categoryKey: CategoryKey
}

export interface ReportInput extends FormDraft {
  locale: Locale
}

export interface StoredAiOutcome {
  version: typeof STORAGE_VERSION
  kind: 'ai'
  id: string
  input: ReportInput
  data: AnalyzeData
  editedByUser: boolean
  createdAt: string
}

export interface StoredManualOutcome {
  version: typeof STORAGE_VERSION
  kind: 'manual'
  id: string
  input: ReportInput
  routing: Routing
  complaint: ComplaintDraft
  editedByUser: boolean
  createdAt: string
}

export type StoredOutcome = StoredAiOutcome | StoredManualOutcome

export function createId(): string {
  try {
    const cryptoApi = globalThis.crypto
    if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
      return cryptoApi.randomUUID()
    }
  } catch {
    // Fall through to the timestamp-based id.
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function isComplaintDraft(value: unknown): value is ComplaintDraft {
  return (
    isRecord(value) &&
    typeof value.title === 'string' &&
    typeof value.body === 'string' &&
    typeof value.requestedAction === 'string'
  )
}

function isRouting(value: unknown): value is Routing {
  if (!isRecord(value)) return false
  const channel = value.filingChannel
  const sourcesOk =
    Array.isArray(value.sourceRefs) &&
    value.sourceRefs.every(
      (source) =>
        isRecord(source) && typeof source.label === 'string' && isHttpUrl(source.url),
    )
  return (
    isCityKey(value.cityKey) &&
    isCategoryKey(value.categoryKey) &&
    typeof value.categoryLabel === 'string' &&
    typeof value.departmentName === 'string' &&
    typeof value.officeHint === 'string' &&
    isStringArray(value.reportingSteps) &&
    isStringArray(value.checklist) &&
    isRecord(channel) &&
    typeof channel.name === 'string' &&
    typeof channel.note === 'string' &&
    (channel.url === null || isHttpUrl(channel.url)) &&
    typeof value.escalation === 'string' &&
    sourcesOk &&
    typeof value.lastVerified === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.lastVerified) &&
    typeof value.isGenericFallback === 'boolean'
  )
}

function isAnalysisResult(value: unknown): value is AnalysisResult {
  return (
    isRecord(value) &&
    isCategoryKey(value.categoryKey) &&
    typeof value.issueSummary === 'string' &&
    typeof value.severity === 'string' &&
    (SEVERITIES as readonly string[]).includes(value.severity) &&
    isStringOrNull(value.safetyRisk) &&
    typeof value.imageUsable === 'boolean' &&
    typeof value.confidence === 'string' &&
    (CONFIDENCES as readonly string[]).includes(value.confidence) &&
    isStringArray(value.missingInformation)
  )
}

function isReportInput(value: unknown): value is ReportInput {
  return (
    isRecord(value) &&
    typeof value.description === 'string' &&
    isLocale(value.locale) &&
    isCityKey(value.cityKey) &&
    isCategoryKey(value.categoryKey)
  )
}

function hasOutcomeBase(value: Record<string, unknown>): boolean {
  return (
    value.version === STORAGE_VERSION &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    isIsoDateString(value.createdAt) &&
    typeof value.editedByUser === 'boolean' &&
    isReportInput(value.input)
  )
}

/** Strict discriminated guard: manual records never pass as AI records and vice versa. */
export function isStoredOutcome(value: unknown): value is StoredOutcome {
  if (!isRecord(value) || !hasOutcomeBase(value)) return false

  if (value.kind === 'ai') {
    if (!isRecord(value.data)) return false
    const data = value.data
    return (
      isAnalysisResult(data.analysis) &&
      isComplaintDraft(data.complaint) &&
      isRouting(data.routing)
    )
  }

  if (value.kind === 'manual') {
    return isRouting(value.routing) && isComplaintDraft(value.complaint)
  }

  return false
}

export function getOutcomeComplaint(outcome: StoredOutcome): ComplaintDraft {
  return outcome.kind === 'ai' ? outcome.data.complaint : outcome.complaint
}

export function getOutcomeRouting(outcome: StoredOutcome): Routing {
  return outcome.kind === 'ai' ? outcome.data.routing : outcome.routing
}

export function withOutcomeComplaint(
  outcome: StoredOutcome,
  complaint: ComplaintDraft,
  editedByUser = true,
): StoredOutcome {
  if (outcome.kind === 'ai') {
    return { ...outcome, editedByUser, data: { ...outcome.data, complaint } }
  }
  return { ...outcome, editedByUser, complaint }
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  return storage === undefined ? getSessionStorage() : storage
}

/**
 * Canonical persisted shape. Only fields needed to render, edit and route the
 * outcome are written; AI provider metadata and any extra properties are dropped.
 */
export function serializeOutcome(outcome: StoredOutcome): StoredOutcome {
  const input: ReportInput = {
    description: outcome.input.description,
    locale: outcome.input.locale,
    cityKey: outcome.input.cityKey,
    categoryKey: outcome.input.categoryKey,
  }
  if (outcome.kind === 'ai') {
    return {
      version: STORAGE_VERSION,
      kind: 'ai',
      id: outcome.id,
      input,
      data: outcome.data,
      editedByUser: outcome.editedByUser,
      createdAt: outcome.createdAt,
    }
  }
  return {
    version: STORAGE_VERSION,
    kind: 'manual',
    id: outcome.id,
    input,
    routing: outcome.routing,
    complaint: outcome.complaint,
    editedByUser: outcome.editedByUser,
    createdAt: outcome.createdAt,
  }
}

export interface FailedPersistenceRouteState {
  outcome: StoredOutcome
  persistenceFailed: true
}

export interface PrintRouteState {
  outcome: StoredOutcome
  print: true
}

export interface PrintFailedPersistenceRouteState {
  outcome: StoredOutcome
  print: true
  persistenceFailed: true
}

export type ResultRouteState =
  | StoredOutcome
  | FailedPersistenceRouteState
  | PrintRouteState
  | PrintFailedPersistenceRouteState

export interface ResultRouteOptions {
  /** Open the result and start the browser print dialog after it renders. */
  print?: boolean
}

/** Keep the normal route state plain; wrap only for print intent or an explicit write failure. */
export function resultRouteState(
  outcome: StoredOutcome,
  persisted: boolean,
  options: ResultRouteOptions = {},
): ResultRouteState {
  if (options.print === true) {
    return persisted
      ? { outcome, print: true }
      : { outcome, print: true, persistenceFailed: true }
  }
  return persisted ? outcome : { outcome, persistenceFailed: true }
}

/** True only for a valid outcome route state created by an "Open and print" action. */
export function routeRequestsPrint(state: unknown): boolean {
  return isRecord(state) && state.print === true && isStoredOutcome(state.outcome)
}

export interface ResolvedResultState {
  outcome: StoredOutcome | null
  persistenceFailed: boolean
}

function readRoutedOutcome(state: unknown): { outcome: StoredOutcome; failed: boolean } | null {
  if (isStoredOutcome(state)) return { outcome: state, failed: false }
  if (isRecord(state) && isStoredOutcome(state.outcome)) {
    return { outcome: state.outcome, failed: state.persistenceFailed === true }
  }
  return null
}

export function saveResult(outcome: StoredOutcome, storage?: StorageLike | null): boolean {
  const store = resolveStorage(storage)
  if (!store) return false
  if (!isStoredOutcome(outcome)) return false
  try {
    store.setItem(RESULT_STORAGE_KEY, JSON.stringify(serializeOutcome(outcome)))
    return true
  } catch {
    return false
  }
}

export function loadResult(storage?: StorageLike | null): StoredOutcome | null {
  const store = resolveStorage(storage)
  if (!store) return null
  try {
    const raw = store.getItem(RESULT_STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isStoredOutcome(parsed) ? serializeOutcome(parsed) : null
  } catch {
    return null
  }
}

/**
 * Choose which outcome `/result` should render.
 *
 * A fresh router outcome wins over an unrelated stored record. Stored edits are
 * preserved only when they have the same outcome id; otherwise the router
 * outcome is persisted (and a failed write is reported instead of falling back
 * to an older result).
 */
export function resolveResultState(
  routerState: unknown,
  storage?: StorageLike | null,
): ResolvedResultState {
  const store = resolveStorage(storage)
  const stored = loadResult(store)
  const routed = readRoutedOutcome(routerState)

  if (routed) {
    if (stored && stored.id === routed.outcome.id) {
      return { outcome: stored, persistenceFailed: routed.failed }
    }
    const saved = saveResult(routed.outcome, store)
    return {
      outcome: routed.outcome,
      persistenceFailed: routed.failed || !saved,
    }
  }

  return { outcome: stored, persistenceFailed: false }
}

export function clearResult(storage?: StorageLike | null): void {
  const store = resolveStorage(storage)
  if (!store) return
  try {
    store.removeItem(RESULT_STORAGE_KEY)
  } catch {
    // Nothing to clear.
  }
}

export function saveInput(draft: FormDraft, storage?: StorageLike | null): boolean {
  const store = resolveStorage(storage)
  if (!store) return false
  const payload = {
    version: STORAGE_VERSION,
    description: draft.description,
    cityKey: isCityKey(draft.cityKey) ? draft.cityKey : 'other',
    categoryKey: isCategoryKey(draft.categoryKey) ? draft.categoryKey : 'other',
  }
  try {
    store.setItem(INPUT_STORAGE_KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}

/** Restores only the typed draft fields. Consent is never stored or restored. */
export function loadInput(storage?: StorageLike | null): FormDraft | null {
  const store = resolveStorage(storage)
  if (!store) return null
  try {
    const raw = store.getItem(INPUT_STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== STORAGE_VERSION) return null
    if (
      typeof parsed.description !== 'string' ||
      !isCityKey(parsed.cityKey) ||
      !isCategoryKey(parsed.categoryKey)
    ) {
      return null
    }
    return {
      description: parsed.description,
      cityKey: parsed.cityKey,
      categoryKey: parsed.categoryKey,
    }
  } catch {
    return null
  }
}

export function clearInput(storage?: StorageLike | null): void {
  const store = resolveStorage(storage)
  if (!store) return
  try {
    store.removeItem(INPUT_STORAGE_KEY)
  } catch {
    // Nothing to clear.
  }
}
