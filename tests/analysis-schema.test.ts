import { describe, expect, it } from 'vitest'
import { LIMITS, extractJsonObject, parseModelOutput } from '../shared/analysis-schema.ts'
import { VALID_MODEL_OUTPUT, validModelJson } from './helpers.ts'

describe('extractJsonObject', () => {
  it('pulls JSON out of a fenced or chatty reply', () => {
    const wrapped = `Here is the result:\n\`\`\`json\n${validModelJson()}\n\`\`\`\nDone.`
    const extracted = extractJsonObject(wrapped)
    expect(extracted).not.toBeNull()
    expect(JSON.parse(extracted!).analysis.categoryKey).toBe('drainage')
  })

  it('returns null when there is no object', () => {
    expect(extractJsonObject('no json here')).toBeNull()
    expect(extractJsonObject('{broken')).toBeNull()
  })
})

describe('parseModelOutput', () => {
  it('parses a well-formed response', () => {
    const result = parseModelOutput(validModelJson())
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.categoryCorrected).toBe(false)
      expect(result.value.analysis.categoryKey).toBe('drainage')
      expect(result.value.complaint.body).toBe(VALID_MODEL_OUTPUT.complaint.body)
    }
  })

  it('rejects unusable shapes', () => {
    for (const raw of ['', 'not json', '{}', '{"analysis":{}}', '[]']) {
      expect(parseModelOutput(raw).ok).toBe(false)
    }
    expect(parseModelOutput('x'.repeat(LIMITS.maxRawLength + 1)).ok).toBe(false)
  })

  it('rejects a body that is too short or a missing summary', () => {
    const shortBody = structuredClone(VALID_MODEL_OUTPUT) as Record<string, unknown>
    ;(shortBody.complaint as Record<string, unknown>).body = 'Too short.'
    expect(parseModelOutput(JSON.stringify(shortBody)).ok).toBe(false)

    const noSummary = structuredClone(VALID_MODEL_OUTPUT) as Record<string, unknown>
    ;(noSummary.analysis as Record<string, unknown>).issueSummary = '   '
    expect(parseModelOutput(JSON.stringify(noSummary)).ok).toBe(false)
  })

  it('maps unknown categories to other and flags the correction', () => {
    const output = structuredClone(VALID_MODEL_OUTPUT) as Record<string, unknown>
    ;(output.analysis as Record<string, unknown>).categoryKey = 'electricity_theft'
    const result = parseModelOutput(JSON.stringify(output))
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.analysis.categoryKey).toBe('other')
      expect(result.categoryCorrected).toBe(true)
    }
  })

  it('falls back to safe defaults for out-of-range enums and caps long text', () => {
    const output = structuredClone(VALID_MODEL_OUTPUT) as Record<string, unknown>
    const analysis = output.analysis as Record<string, unknown>
    analysis.severity = 'critical'
    analysis.confidence = 'certain'
    analysis.missingInformation = ['x'.repeat(500), '', 'ok']
    ;(output.complaint as Record<string, unknown>).title = 'T'.repeat(400)

    const result = parseModelOutput(JSON.stringify(output))
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.analysis.severity).toBe('medium')
      expect(result.value.analysis.confidence).toBe('low')
      expect(result.value.analysis.missingInformation).toHaveLength(2)
      expect(result.value.analysis.missingInformation[0].length).toBeLessThanOrEqual(LIMITS.missingItem)
      expect(result.value.complaint.title.length).toBeLessThanOrEqual(LIMITS.title)
    }
  })
})
