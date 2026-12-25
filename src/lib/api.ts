/**
 * Browser client for `POST /api/analyze-issue`.
 *
 * The response is treated as untrusted too: the shape is checked before any of
 * it is rendered. The request body has exactly four keys. A client abort
 * timeout turns a slow request into a clear TIMEOUT error; no automatic retry
 * is ever made here.
 */

import type {
  AnalyzeData,
  AnalyzeMeta,
  AnalyzeResponse,
  ApiErrorCode,
  CityKey,
  Locale,
} from '../../shared/types.ts'
import { API_ERROR_CODES, CONFIDENCES, SEVERITIES } from '../../shared/types.ts'
import { isCategoryKey, isCityKey, isHttpUrl, isLocale } from './guards.ts'

export type ClientErrorCode = ApiErrorCode | 'NETWORK' | 'UNKNOWN' | 'TIMEOUT'

export type ClientResult =
  | { ok: true; data: AnalyzeData; meta: AnalyzeMeta }
  | { ok: false; code: ClientErrorCode; retryAfterSeconds?: number }

export const CLIENT_TIMEOUT_MS = 30_000

const FALLBACK_ELIGIBLE = new Set<ClientErrorCode>([
  'AI_DISABLED',
  'AI_UNAVAILABLE',
  'RATE_LIMITED',
  'CONTENT_REJECTED',
  'INTERNAL_ERROR',
  'NETWORK',
  'TIMEOUT',
  'UNKNOWN',
])

/** Only a subset of failures should offer the plain-template fallback. */
export function isFallbackEligible(code: ClientErrorCode): boolean {
  return FALLBACK_ELIGIBLE.has(code)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isStringOrNull(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function isAnalyzeData(value: unknown): value is AnalyzeData {
  if (!isRecord(value)) return false
  const { analysis, complaint, routing } = value
  if (!isRecord(analysis) || !isRecord(complaint) || !isRecord(routing)) return false

  const analysisOk =
    typeof analysis.issueSummary === 'string' &&
    isCategoryKey(analysis.categoryKey) &&
    typeof analysis.severity === 'string' &&
    (SEVERITIES as readonly string[]).includes(analysis.severity) &&
    isStringOrNull(analysis.safetyRisk) &&
    typeof analysis.imageUsable === 'boolean' &&
    typeof analysis.confidence === 'string' &&
    (CONFIDENCES as readonly string[]).includes(analysis.confidence) &&
    isStringArray(analysis.missingInformation)

  const complaintOk =
    typeof complaint.title === 'string' &&
    typeof complaint.body === 'string' &&
    typeof complaint.requestedAction === 'string'

  const channel = routing.filingChannel
  const sourcesOk =
    Array.isArray(routing.sourceRefs) &&
    routing.sourceRefs.every(
      (source) =>
        isRecord(source) && typeof source.label === 'string' && isHttpUrl(source.url),
    )
  const routingOk =
    isCityKey(routing.cityKey) &&
    isCategoryKey(routing.categoryKey) &&
    typeof routing.categoryLabel === 'string' &&
    typeof routing.departmentName === 'string' &&
    typeof routing.officeHint === 'string' &&
    isStringArray(routing.reportingSteps) &&
    isStringArray(routing.checklist) &&
    isRecord(channel) &&
    typeof channel.name === 'string' &&
    typeof channel.note === 'string' &&
    (channel.url === null || isHttpUrl(channel.url)) &&
    typeof routing.escalation === 'string' &&
    sourcesOk &&
    typeof routing.lastVerified === 'string' &&
    typeof routing.isGenericFallback === 'boolean'

  return analysisOk && complaintOk && routingOk
}

function isAnalyzeMeta(value: unknown): value is AnalyzeMeta {
  return (
    isRecord(value) &&
    typeof value.requestId === 'string' &&
    typeof value.provider === 'string' &&
    typeof value.model === 'string' &&
    typeof value.promptVersion === 'string' &&
    Array.isArray(value.lintActions) &&
    typeof value.categoryCorrected === 'boolean' &&
    typeof value.durationMs === 'number' &&
    value.aiGenerated === true
  )
}

function toErrorCode(value: unknown): ClientErrorCode {
  if (typeof value === 'string' && (API_ERROR_CODES as readonly string[]).includes(value)) {
    return value as ApiErrorCode
  }
  return 'UNKNOWN'
}

export interface AnalyzeInput {
  description: string
  locale: Locale
  cityKey: CityKey
}

export interface AnalyzeOptions {
  timeoutMs?: number
  fetchImpl?: typeof fetch
}

export async function analyzeIssue(
  input: AnalyzeInput,
  options: AnalyzeOptions = {},
): Promise<ClientResult> {
  const timeoutMs =
    typeof options.timeoutMs === 'number' && options.timeoutMs > 0
      ? options.timeoutMs
      : CLIENT_TIMEOUT_MS
  const fetchImpl = options.fetchImpl ?? fetch
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  try {
    if (!isLocale(input.locale) || !isCityKey(input.cityKey)) {
      return { ok: false, code: 'INVALID_INPUT' }
    }

    let response: Response
    try {
      response = await fetchImpl('/api/analyze-issue', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          description: input.description,
          locale: input.locale,
          cityKey: input.cityKey,
          consentAccepted: true,
        }),
        signal: controller.signal,
      })
    } catch {
      return { ok: false, code: timedOut ? 'TIMEOUT' : 'NETWORK' }
    }

    let payload: unknown
    try {
      payload = await response.json()
    } catch {
      if (timedOut) return { ok: false, code: 'TIMEOUT' }
      return { ok: false, code: response.ok ? 'UNKNOWN' : 'NETWORK' }
    }

    const envelope = payload as AnalyzeResponse
    if (isRecord(envelope) && envelope.ok === true) {
      if (isAnalyzeData(envelope.data) && isAnalyzeMeta(envelope.meta)) {
        return { ok: true, data: envelope.data, meta: envelope.meta }
      }
      return { ok: false, code: 'UNKNOWN' }
    }

    if (isRecord(envelope) && envelope.ok === false && isRecord(envelope.error)) {
      const error = envelope.error as Record<string, unknown>
      return {
        ok: false,
        code: toErrorCode(error.code),
        retryAfterSeconds:
          typeof error.retryAfterSeconds === 'number' ? error.retryAfterSeconds : undefined,
      }
    }

    return { ok: false, code: 'UNKNOWN' }
  } finally {
    clearTimeout(timer)
  }
}
