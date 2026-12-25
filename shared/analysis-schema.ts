/**
 * Validation and normalisation of the model's JSON output.
 *
 * The provider may return code fences, extra prose, wrong enums or oversized
 * fields. Nothing reaches the UI until it passes through here. Unknown enum
 * values are corrected to safe defaults rather than trusted.
 */

import type { AnalysisResult, CategoryKey, ComplaintDraft, Confidence, Severity } from './types.ts'
import { CATEGORY_KEYS, CONFIDENCES, SEVERITIES } from './types.ts'

export interface ModelOutput {
  analysis: AnalysisResult
  complaint: ComplaintDraft
}

export type ParseResult =
  | { ok: true; value: ModelOutput; categoryCorrected: boolean }
  | { ok: false; reason: string }

export const LIMITS = {
  summary: 500,
  safetyRisk: 240,
  title: 140,
  body: 3000,
  requestedAction: 320,
  missingItem: 160,
  maxMissingItems: 5,
  minBody: 200,
  maxRawLength: 100_000,
} as const

/** Strip HTML tags and normalise whitespace without destroying paragraphs. */
export function cleanText(value: string, maxLength: number): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength)
    .trim()
}

/** Pull the first JSON object out of a possibly fenced or chatty response. */
export function extractJsonObject(raw: string): string | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1] : raw
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start === -1 || end <= start) return null
  return candidate.slice(start, end + 1)
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? cleanText(value, maxLength) : ''
}

function asEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback
}

function asCategory(value: unknown): { key: CategoryKey; corrected: boolean } {
  if (typeof value === 'string' && (CATEGORY_KEYS as readonly string[]).includes(value)) {
    return { key: value as CategoryKey, corrected: false }
  }
  return { key: 'other', corrected: true }
}

export function parseModelOutput(raw: string): ParseResult {
  if (raw.length > LIMITS.maxRawLength) {
    return { ok: false, reason: 'response_too_large' }
  }

  const json = extractJsonObject(raw)
  if (!json) return { ok: false, reason: 'no_json_object' }

  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    return { ok: false, reason: 'invalid_json' }
  }

  const root = asRecord(parsed)
  if (!root) return { ok: false, reason: 'root_not_object' }

  const analysisRaw = asRecord(root.analysis)
  const complaintRaw = asRecord(root.complaint)
  if (!analysisRaw || !complaintRaw) return { ok: false, reason: 'missing_sections' }

  const category = asCategory(analysisRaw.categoryKey)
  const issueSummary = asString(analysisRaw.issueSummary, LIMITS.summary)
  const severity = asEnum<Severity>(analysisRaw.severity, SEVERITIES, 'medium')
  const confidence = asEnum<Confidence>(analysisRaw.confidence, CONFIDENCES, 'low')
  const safetyRiskRaw = asString(analysisRaw.safetyRisk, LIMITS.safetyRisk)
  const imageUsable = typeof analysisRaw.imageUsable === 'boolean' ? analysisRaw.imageUsable : true

  const missingInformation = Array.isArray(analysisRaw.missingInformation)
    ? analysisRaw.missingInformation
        .map((item) => asString(item, LIMITS.missingItem))
        .filter((item) => item.length > 0)
        .slice(0, LIMITS.maxMissingItems)
    : []

  const title = asString(complaintRaw.title, LIMITS.title)
  const body = asString(complaintRaw.body, LIMITS.body)
  const requestedAction = asString(complaintRaw.requestedAction, LIMITS.requestedAction)

  if (!issueSummary) return { ok: false, reason: 'empty_summary' }
  if (!title) return { ok: false, reason: 'empty_title' }
  if (body.length < LIMITS.minBody) return { ok: false, reason: 'body_too_short' }
  if (!requestedAction) return { ok: false, reason: 'empty_requested_action' }

  return {
    ok: true,
    categoryCorrected: category.corrected,
    value: {
      analysis: {
        categoryKey: category.key,
        issueSummary,
        severity,
        safetyRisk: safetyRiskRaw.length > 0 ? safetyRiskRaw : null,
        imageUsable,
        confidence,
        missingInformation,
      },
      complaint: { title, body, requestedAction },
    },
  }
}
