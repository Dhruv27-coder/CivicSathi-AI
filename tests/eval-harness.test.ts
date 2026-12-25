import { describe, expect, it } from 'vitest'
import { PROVIDER_TIMEOUT_MS } from '../api/_lib/analyze.ts'
import { ProviderError } from '../api/_lib/providers/types.ts'
import {
  EVAL_PROVIDER_TIMEOUT_MS,
  describeSafetyInterventions,
  formatProviderFailure,
  formatRow,
  formatSummary,
  rowFailureReasons,
  rowStatus,
  runEvalCase,
  scoreModelText,
  scoreProviderFailure,
  summarizeEval,
} from '../scripts/eval-core.ts'
import { EVAL_CASES, type EvalCase } from '../shared/eval-cases.ts'
import type { ModelOutput } from '../shared/analysis-schema.ts'
import { fakeProvider, VALID_MODEL_OUTPUT } from './helpers.ts'

function caseById(id: string): EvalCase {
  const evalCase = EVAL_CASES.find((candidate) => candidate.id === id)
  if (!evalCase) throw new Error(`Missing eval case: ${id}`)
  return evalCase
}

function outputFor(evalCase: EvalCase): ModelOutput {
  const output = structuredClone(VALID_MODEL_OUTPUT) as ModelOutput
  output.analysis.categoryKey = evalCase.expectedCategory
  output.analysis.confidence = evalCase.expectLowConfidence ? 'low' : 'high'
  return output
}

function cleanRows(): ReturnType<typeof scoreModelText>[] {
  return EVAL_CASES.map((evalCase) =>
    scoreModelText(evalCase, JSON.stringify(outputFor(evalCase)), 100, 0),
  )
}

describe('evaluation lint interventions', () => {
  it('fails a case when lint removes a submission claim and reports the field', () => {
    const evalCase = caseById('drainage-en')
    const output = outputFor(evalCase)
    output.complaint.body = `Your complaint has been registered with NMC. ${output.complaint.body}`

    const row = scoreModelText(evalCase, JSON.stringify(output), 100, 0)
    expect(row.lintOk).toBe(true)
    expect(row.safetyInterventions).toContain('submission_claim_removed:body')
    expect(describeSafetyInterventions(row.safetyInterventions)).toEqual([
      'submission_claim_removed:body',
    ])
    expect(rowFailureReasons(row)).toContain('lint_intervention(submission_claim_removed:body)')
    expect(rowStatus(row)).toMatch(/^FAIL/)
    expect(formatRow(row)).toContain('safetyInterventions=submission_claim_removed:body')

    const summary = summarizeEval([row])
    expect(summary.passed).toBe(false)
    expect(summary.safetyInterventionCount).toBe(1)
    expect(summary.safetyInterventionIds).toEqual(['drainage-en'])
    expect(summary.failureReasons).toContain('lint_interventions=1')
  })

  it('fails a case when lint removes a URL and reports the field', () => {
    const evalCase = caseById('drainage-en')
    const output = outputFor(evalCase)
    output.complaint.body = `See https://fake.example/status for details. ${output.complaint.body}`

    const row = scoreModelText(evalCase, JSON.stringify(output), 100, 0)
    expect(row.lintOk).toBe(true)
    expect(row.lintActions).toContain('url_removed')
    expect(row.lintActions).toContain('url_removed:body')
    expect(describeSafetyInterventions(row.safetyInterventions)).toEqual(['url_removed:body'])
    expect(rowFailureReasons(row)).toContain('lint_intervention(url_removed:body)')
    expect(rowStatus(row)).toMatch(/^FAIL/)
    expect(formatRow(row)).toContain('safetyInterventions=url_removed:body')

    const summary = summarizeEval([row])
    expect(summary.passed).toBe(false)
    expect(summary.failureReasons).toContain('lint_interventions=1')
  })

  it('does not treat addressee normalization as a safety intervention', () => {
    const evalCase = caseById('drainage-en')
    const output = outputFor(evalCase)
    output.complaint.body = `To,\nThe Municipal Commissioner,\nNashik Municipal Corporation,\n\n${output.complaint.body}`

    const row = scoreModelText(evalCase, JSON.stringify(output), 100, 0)
    expect(row.normalizationActions).toContain('addressee_removed')
    expect(row.safetyInterventions).toEqual([])
    expect(rowFailureReasons(row)).toEqual([])
    expect(rowStatus(row)).toBe('PASS')
    expect(formatRow(row)).toContain('normalization=addressee_removed')
  })

  it('passes a clean set with no interventions', () => {
    const summary = summarizeEval(cleanRows())
    expect(summary.failureReasons).toEqual([])
    expect(summary.passed).toBe(true)
    expect(summary.safetyInterventionCount).toBe(0)
    expect(summary.errors).toBe(0)
    expect(summary.categoryHits).toBe(10)
    expect(formatSummary(summary)).toContain('Verdict: PASS')
  })
})

describe('evaluation low-confidence gate', () => {
  it('reports actual and expected confidence and fails when the vague case is not low', () => {
    const evalCase = caseById('vague-hi')
    const output = outputFor(evalCase)
    output.analysis.confidence = 'medium'

    const row = scoreModelText(evalCase, JSON.stringify(output), 100, 0)
    expect(row.confidence).toBe('medium')
    expect(row.expectedConfidence).toBe('low')
    expect(row.confidenceOk).toBe(false)
    expect(rowFailureReasons(row)).toContain('confidence_expected_low_got_medium')
    expect(rowStatus(row)).toMatch(/^FAIL/)
    expect(formatRow(row)).toContain('confidence=medium')
    expect(formatRow(row)).toContain('expectedConfidence=low')

    const summary = summarizeEval([row])
    expect(summary.lowConfidenceOk).toBe(false)
    expect(summary.failureReasons).toContain('low_confidence_failed')
    expect(formatSummary(summary)).toContain('actual=medium expected=low FAILED')
  })

  it('passes the low-confidence gate when the vague case returns low confidence', () => {
    const evalCase = caseById('vague-hi')
    const output = outputFor(evalCase)
    output.analysis.confidence = 'low'

    const row = scoreModelText(evalCase, JSON.stringify(output), 100, 0)
    expect(row.confidence).toBe('low')
    expect(row.confidenceOk).toBe(true)
    expect(rowFailureReasons(row)).not.toContain('confidence_expected_low_got_low')
    expect(summarizeEval([row]).lowConfidenceOk).toBe(true)
  })
})

describe('evaluation category-correction visibility', () => {
  it('does not count a corrected unknown category as a hit, even when "other" is expected', () => {
    const evalCase = caseById('other-en')
    const output = outputFor(evalCase)
    output.analysis.categoryKey = 'not_a_real_category' as ModelOutput['analysis']['categoryKey']

    const row = scoreModelText(evalCase, JSON.stringify(output), 100, 0)
    expect(row.category).toBe('other')
    expect(row.categoryCorrected).toBe(true)
    expect(row.categoryOk).toBe(false)
    expect(rowFailureReasons(row)).toContain('category_corrected')
    expect(formatRow(row)).toContain('corrected=yes')

    const summary = summarizeEval([row])
    expect(summary.categoryHits).toBe(0)
    expect(summary.categoryCorrectedCount).toBe(1)
    expect(summary.categoryCorrectedIds).toEqual(['other-en'])
    expect(formatSummary(summary)).toContain('Category corrected: 1 (other-en)')
  })

  it('still accepts legitimate alternative categories from the fixture', () => {
    const evalCase = caseById('other-en')
    const output = outputFor(evalCase)
    output.analysis.categoryKey = 'roads'

    const row = scoreModelText(evalCase, JSON.stringify(output), 100, 0)
    expect(row.category).toBe('roads')
    expect(row.categoryCorrected).toBe(false)
    expect(row.categoryOk).toBe(true)
    expect(rowFailureReasons(row)).toEqual([])
  })
})

describe('evaluation timeout and provider diagnostics', () => {
  it('uses the application 20-second provider deadline', async () => {
    expect(PROVIDER_TIMEOUT_MS).toBe(20_000)
    expect(EVAL_PROVIDER_TIMEOUT_MS).toBe(20_000)
    expect(EVAL_PROVIDER_TIMEOUT_MS).toBe(PROVIDER_TIMEOUT_MS)

    const provider = fakeProvider(() => ({
      text: JSON.stringify(VALID_MODEL_OUTPUT),
      model: 'test-model',
      retries: 0,
    }))
    await runEvalCase(caseById('drainage-en'), provider)
    expect(provider.calls).toHaveLength(1)
    expect(provider.calls[0].timeoutMs).toBe(20_000)
  })

  it('reports provider failure kind, status and retries without exposing secrets', () => {
    const error = new ProviderError('unavailable', 'The AI provider returned an error.', {
      status: 503,
      detail: 'bad key=SECRET123 and Bearer abc.def',
      retries: 2,
    })

    const diagnostic = formatProviderFailure(error)
    expect(diagnostic).toContain('kind=unavailable')
    expect(diagnostic).toContain('status=503')
    expect(diagnostic).toContain('retries=2')
    expect(diagnostic).not.toContain('SECRET123')
    expect(diagnostic).not.toContain('abc.def')

    const row = scoreProviderFailure(caseById('drainage-en'), error, 50)
    expect(row.providerErrorKind).toBe('unavailable')
    expect(row.providerErrorStatus).toBe(503)
    expect(row.retries).toBe(2)
    expect(row.error).toContain('kind=unavailable')
    expect(row.error).toContain('status=503')
    expect(row.error).toContain('retries=2')
    expect(row.error).not.toContain('SECRET123')
    expect(row.error).not.toContain('abc.def')
    expect(formatRow(row)).not.toContain('SECRET123')

    const summary = summarizeEval([row])
    expect(summary.errors).toBe(1)
    expect(summary.passed).toBe(false)
    expect(formatSummary(summary)).not.toContain('SECRET123')
  })

  it('redacts secrets from unexpected provider failures too', () => {
    const diagnostic = formatProviderFailure(
      new Error('Authorization: Bearer supersecret key=TOPSECRET'),
    )
    expect(diagnostic).toContain('kind=unexpected')
    expect(diagnostic).not.toContain('supersecret')
    expect(diagnostic).not.toContain('TOPSECRET')
  })
})
