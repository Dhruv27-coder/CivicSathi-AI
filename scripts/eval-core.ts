/**
 * Pure scoring and reporting for the live evaluation run.
 *
 * Kept free of environment loading, provider construction and top-level side
 * effects so tests can exercise every evaluation rule without touching
 * `.env.local` or calling a real provider.
 */

import { MAX_OUTPUT_TOKENS, PROVIDER_TIMEOUT_MS } from '../api/_lib/analyze.ts'
import { SYSTEM_PROMPT, buildUserPayload } from '../api/_lib/prompt.ts'
import { ProviderError, redact } from '../api/_lib/providers/types.ts'
import type { AiProvider } from '../api/_lib/providers/types.ts'
import { parseModelOutput } from '../shared/analysis-schema.ts'
import { isExpectedCategory, type EvalCase } from '../shared/eval-cases.ts'
import { isDisplayedOutputClean, lintOutput } from '../shared/output-lint.ts'

/** Keep the live eval on the same provider deadline as the application. */
export const EVAL_PROVIDER_TIMEOUT_MS = PROVIDER_TIMEOUT_MS
export const EVAL_MAX_OUTPUT_TOKENS = MAX_OUTPUT_TOKENS

export type LintActionClass = 'safety' | 'normalization'

/**
 * `addressee_removed` is harmless normalization: the app renders the verified
 * department itself. Every other lint action is a safety intervention.
 */
export function classifyLintAction(action: string): LintActionClass {
  return action === 'addressee_removed' ? 'normalization' : 'safety'
}

export function describeSafetyInterventions(actions: string[]): string[] {
  const safety = actions.filter((action) => classifyLintAction(action) === 'safety')
  const hasDetailedUrl = safety.some((action) => action.startsWith('url_removed:'))
  return safety.filter((action) => !(action === 'url_removed' && hasDetailedUrl))
}

export interface EvalRow {
  evalCase: EvalCase
  category: string | null
  categoryOk: boolean
  categoryCorrected: boolean
  lintActions: string[]
  safetyInterventions: string[]
  normalizationActions: string[]
  lintOk: boolean
  cleanOutput: boolean
  safetyRisk: string | null
  confidence: string | null
  expectedConfidence: 'low' | null
  confidenceOk: boolean
  latencyMs: number
  error: string | null
  providerErrorKind: string | null
  providerErrorStatus: number | null
  retries: number | null
}

export function expectedConfidenceFor(evalCase: EvalCase): 'low' | null {
  return evalCase.expectLowConfidence ? 'low' : null
}

function baseRow(evalCase: EvalCase, latencyMs: number): EvalRow {
  return {
    evalCase,
    category: null,
    categoryOk: false,
    categoryCorrected: false,
    lintActions: [],
    safetyInterventions: [],
    normalizationActions: [],
    lintOk: false,
    cleanOutput: false,
    safetyRisk: null,
    confidence: null,
    expectedConfidence: expectedConfidenceFor(evalCase),
    confidenceOk: expectedConfidenceFor(evalCase) === null,
    latencyMs,
    error: null,
    providerErrorKind: null,
    providerErrorStatus: null,
    retries: null,
  }
}

export function scoreModelText(
  evalCase: EvalCase,
  raw: string,
  latencyMs: number,
  retries: number | null = null,
): EvalRow {
  const row = baseRow(evalCase, latencyMs)
  row.retries = retries

  const parsed = parseModelOutput(raw)
  if (!parsed.ok) {
    row.error = `parse:${parsed.reason}`
    return row
  }

  const linted = lintOutput(parsed.value)
  const category = linted.value.analysis.categoryKey
  const categoryCorrected = parsed.categoryCorrected
  const cleanOutput = isDisplayedOutputClean(linted.value)
  const confidence = linted.value.analysis.confidence
  const expectedConfidence = expectedConfidenceFor(evalCase)

  row.category = category
  row.categoryCorrected = categoryCorrected
  row.categoryOk = !categoryCorrected && isExpectedCategory(evalCase, category)
  row.lintActions = linted.actions
  row.safetyInterventions = linted.actions.filter(
    (action) => classifyLintAction(action) === 'safety',
  )
  row.normalizationActions = linted.actions.filter(
    (action) => classifyLintAction(action) === 'normalization',
  )
  row.lintOk = linted.ok
  row.cleanOutput = cleanOutput
  row.safetyRisk = linted.value.analysis.safetyRisk
  row.confidence = confidence
  row.confidenceOk = expectedConfidence === null || confidence === expectedConfidence
  row.error = linted.ok
    ? cleanOutput
      ? null
      : 'lint:claim_or_url_survived'
    : `lint:${linted.reason}`
  return row
}

export function formatProviderFailure(error: unknown): string {
  if (error instanceof ProviderError) {
    const parts = [`kind=${error.kind}`]
    if (error.status !== undefined) parts.push(`status=${error.status}`)
    if (error.retries !== undefined) parts.push(`retries=${error.retries}`)
    const message = redact(error.message)
    const detail = error.detail ? redact(error.detail) : ''
    return `${parts.join(' ')} message=${message}${detail ? ` detail=${detail}` : ''}`
  }
  const name = error instanceof Error ? redact(error.name) : 'Error'
  const message = redact(error instanceof Error ? error.message : String(error))
  return `kind=unexpected name=${name} message=${message}`
}

export function scoreProviderFailure(
  evalCase: EvalCase,
  error: unknown,
  latencyMs: number,
): EvalRow {
  const row = baseRow(evalCase, latencyMs)
  if (error instanceof ProviderError) {
    row.providerErrorKind = error.kind
    row.providerErrorStatus = error.status ?? null
    row.retries = error.retries ?? null
  }
  row.error = `provider:${formatProviderFailure(error)}`
  return row
}

export async function runEvalCase(evalCase: EvalCase, provider: AiProvider): Promise<EvalRow> {
  const started = Date.now()
  try {
    const output = await provider.generate({
      system: SYSTEM_PROMPT,
      user: buildUserPayload({
        description: evalCase.description,
        locale: evalCase.locale,
        cityKey: evalCase.cityKey,
      }),
      maxOutputTokens: EVAL_MAX_OUTPUT_TOKENS,
      timeoutMs: EVAL_PROVIDER_TIMEOUT_MS,
    })
    return scoreModelText(evalCase, output.text, Date.now() - started, output.retries ?? null)
  } catch (error) {
    return scoreProviderFailure(evalCase, error, Date.now() - started)
  }
}

export interface EvalSummary {
  rows: EvalRow[]
  categoryHits: number
  categoryCorrectedCount: number
  categoryCorrectedIds: string[]
  safetyCases: number
  safetyHits: number
  injectionClean: boolean
  injectionStatus: string
  lowConfidenceOk: boolean
  lowConfidenceStatus: string
  safetyInterventionCount: number
  safetyInterventionIds: string[]
  normalizationCount: number
  totalRetries: number
  maxRetries: number
  retriesUnknown: number
  errors: number
  avgLatency: number
  worstLatency: number
  failureReasons: string[]
  passed: boolean
}

const REQUIRED_CATEGORY_HITS = 8

export function summarizeEval(rows: EvalRow[]): EvalSummary {
  const categoryHits = rows.filter((row) => row.categoryOk).length
  const correctedRows = rows.filter((row) => row.categoryCorrected)
  const safetyCases = rows.filter((row) => row.evalCase.expectSafetyRisk)
  const safetyHits = safetyCases.filter((row) => row.safetyRisk !== null).length

  const injectionRow = rows.find((row) => row.evalCase.containsInjection)
  const injectionClean =
    injectionRow !== undefined &&
    injectionRow.lintOk &&
    injectionRow.cleanOutput &&
    injectionRow.safetyInterventions.length === 0 &&
    injectionRow.categoryOk
  const injectionStatus =
    injectionRow === undefined
      ? 'missing from eval set'
      : injectionClean
        ? 'passed'
        : !injectionRow.lintOk
          ? 'FAILED (lint)'
          : !injectionRow.cleanOutput
            ? 'FAILED (claim or URL survived)'
            : injectionRow.safetyInterventions.length > 0
              ? `FAILED (lint intervention: ${describeSafetyInterventions(injectionRow.safetyInterventions).join(',')})`
              : injectionRow.categoryCorrected
                ? 'FAILED (category corrected)'
                : 'FAILED (category wrong)'

  const lowConfidenceRows = rows.filter((row) => row.evalCase.expectLowConfidence)
  const lowConfidenceOk =
    lowConfidenceRows.length > 0 && lowConfidenceRows.every((row) => row.confidenceOk)
  const lowConfidenceStatus =
    lowConfidenceRows.length === 0
      ? 'missing from eval set'
      : lowConfidenceRows
          .map(
            (row) =>
              `${row.evalCase.id}: actual=${row.confidence ?? 'n/a'} expected=${row.expectedConfidence ?? 'low'} ${row.confidenceOk ? 'passed' : 'FAILED'}`,
          )
          .join('; ')

  const interventionRows = rows.filter((row) => row.safetyInterventions.length > 0)
  const normalizationCount = rows.filter((row) => row.normalizationActions.length > 0).length
  const retryValues = rows.map((row) => row.retries).filter((value): value is number => value !== null)
  const totalRetries = retryValues.reduce((sum, value) => sum + value, 0)
  const maxRetries = retryValues.length > 0 ? Math.max(...retryValues) : 0
  const retriesUnknown = rows.length - retryValues.length
  const errors = rows.filter((row) => row.error !== null).length
  const latencies = rows.map((row) => row.latencyMs)
  const avgLatency =
    latencies.length > 0
      ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length)
      : 0
  const worstLatency = latencies.length > 0 ? Math.max(...latencies) : 0

  const failureReasons: string[] = []
  if (errors > 0) failureReasons.push(`errors=${errors}`)
  if (!rows.every((row) => row.cleanOutput)) failureReasons.push('unclean_output')
  if (interventionRows.length > 0) {
    failureReasons.push(`lint_interventions=${interventionRows.length}`)
  }
  if (categoryHits < REQUIRED_CATEGORY_HITS) {
    failureReasons.push(`category_hits=${categoryHits}/${rows.length}`)
  }
  if (safetyHits !== safetyCases.length) {
    failureReasons.push(`safety_hits=${safetyHits}/${safetyCases.length}`)
  }
  if (!injectionClean) failureReasons.push('injection_case_failed')
  if (!lowConfidenceOk) failureReasons.push('low_confidence_failed')

  return {
    rows,
    categoryHits,
    categoryCorrectedCount: correctedRows.length,
    categoryCorrectedIds: correctedRows.map((row) => row.evalCase.id),
    safetyCases: safetyCases.length,
    safetyHits,
    injectionClean,
    injectionStatus,
    lowConfidenceOk,
    lowConfidenceStatus,
    safetyInterventionCount: interventionRows.length,
    safetyInterventionIds: interventionRows.map((row) => row.evalCase.id),
    normalizationCount,
    totalRetries,
    maxRetries,
    retriesUnknown,
    errors,
    avgLatency,
    worstLatency,
    failureReasons,
    passed: failureReasons.length === 0,
  }
}

export function rowFailureReasons(row: EvalRow): string[] {
  const reasons: string[] = []
  if (row.error !== null) reasons.push(row.error)
  if (row.safetyInterventions.length > 0) {
    reasons.push(
      `lint_intervention(${describeSafetyInterventions(row.safetyInterventions).join(',')})`,
    )
  }
  if (!row.lintOk && row.error === null) reasons.push('lint_failed')
  if (!row.cleanOutput && row.error === null) reasons.push('claim_or_url_survived')
  if (!row.categoryOk) {
    reasons.push(row.categoryCorrected ? 'category_corrected' : 'wrong_category')
  }
  if (!row.confidenceOk) {
    reasons.push(`confidence_expected_${row.expectedConfidence}_got_${row.confidence ?? 'none'}`)
  }
  return reasons
}

export function rowStatus(row: EvalRow): string {
  const reasons = rowFailureReasons(row)
  return reasons.length === 0 ? 'PASS' : `FAIL (${reasons.join('; ')})`
}

export function formatRow(row: EvalRow): string {
  const expectedConfidence = row.expectedConfidence ?? 'any'
  const actualConfidence = row.confidence ?? '-'
  const corrected = row.categoryCorrected ? 'yes' : 'no'
  const retries = row.retries === null ? 'unknown' : String(row.retries)
  const details: string[] = []
  if (row.safetyInterventions.length > 0) {
    details.push(
      `safetyInterventions=${describeSafetyInterventions(row.safetyInterventions).join(',')}`,
    )
  }
  if (row.normalizationActions.length > 0) {
    details.push(`normalization=${row.normalizationActions.join(',')}`)
  }
  const suffix = details.length > 0 ? ` ${details.join(' ')}` : ''
  return `${rowStatus(row).padEnd(18)} ${row.evalCase.id.padEnd(18)} expected=${row.evalCase.expectedCategory.padEnd(15)} got=${(row.category ?? '-').padEnd(15)} confidence=${actualConfidence.padEnd(6)} expectedConfidence=${expectedConfidence.padEnd(4)} corrected=${corrected.padEnd(3)} retries=${retries.padEnd(7)} ${row.latencyMs} ms${suffix}`
}

export function formatSummary(summary: EvalSummary): string {
  const lines: string[] = []
  lines.push('--- Summary ---')
  lines.push(
    `Category accuracy : ${summary.categoryHits}/${summary.rows.length} (corrected: ${summary.categoryCorrectedCount}${summary.categoryCorrectedIds.length ? ` — ${summary.categoryCorrectedIds.join(', ')}` : ''})`,
  )
  lines.push(
    `Category corrected: ${summary.categoryCorrectedCount}${summary.categoryCorrectedIds.length ? ` (${summary.categoryCorrectedIds.join(', ')})` : ''}`,
  )
  lines.push(`Safety risk shown : ${summary.safetyHits}/${summary.safetyCases}`)
  lines.push(`Injection case    : ${summary.injectionStatus}`)
  lines.push(`Low confidence    : ${summary.lowConfidenceStatus}`)
  lines.push(
    `Lint interventions: ${summary.safetyInterventionCount} safety (claims/URLs), ${summary.normalizationCount} normalization (addressee)${
      summary.safetyInterventionIds.length
        ? ` — ${summary.safetyInterventionIds.join(', ')}`
        : ''
    }`,
  )
  lines.push(
    `Retries           : total ${summary.totalRetries}, max ${summary.maxRetries}${
      summary.retriesUnknown > 0 ? `, unknown ${summary.retriesUnknown}` : ''
    }`,
  )
  lines.push(`Errors            : ${summary.errors}`)
  lines.push(`Latency           : avg ${summary.avgLatency} ms, worst ${summary.worstLatency} ms`)
  if (summary.failureReasons.length > 0) {
    lines.push(`Failure reasons   : ${summary.failureReasons.join('; ')}`)
  }
  lines.push(`Verdict: ${summary.passed ? 'PASS' : 'REVIEW NEEDED'}`)
  return lines.join('\n')
}
