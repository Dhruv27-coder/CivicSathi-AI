import { describe, expect, it } from 'vitest'
import { MAX_DESCRIPTION, MIN_DESCRIPTION, validateAnalyzeRequest } from '../shared/validate-request.ts'

const valid = {
  description: 'The drain on College Road has been overflowing for four days.',
  locale: 'en',
  cityKey: 'nashik',
  consentAccepted: true,
}

describe('validateAnalyzeRequest', () => {
  it('accepts a valid request and trims the description', () => {
    const result = validateAnalyzeRequest({ ...valid, description: `  ${valid.description}\r\n ` })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.description).toBe(valid.description)
      expect(result.value.locale).toBe('en')
      expect(result.value.cityKey).toBe('nashik')
      expect(result.value.consentAccepted).toBe(true)
    }
  })

  it('rejects non-object bodies', () => {
    for (const body of [null, 'text', 42, []]) {
      const result = validateAnalyzeRequest(body)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.code).toBe('INVALID_INPUT')
    }
  })

  it('requires consent to be exactly true before anything else', () => {
    for (const consentAccepted of [false, 'true', 1, undefined]) {
      const result = validateAnalyzeRequest({ ...valid, consentAccepted, extra: 'x' })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.code).toBe('CONSENT_REQUIRED')
    }
  })

  it('rejects unknown fields', () => {
    const result = validateAnalyzeRequest({ ...valid, imageUrl: 'https://example.com/a.jpg' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('INVALID_INPUT')
      expect(result.message).toContain('imageUrl')
    }
  })

  it('enforces the description length bounds', () => {
    const short = validateAnalyzeRequest({ ...valid, description: 'a'.repeat(MIN_DESCRIPTION - 1) })
    expect(short.ok).toBe(false)
    if (!short.ok) expect(short.code).toBe('INVALID_INPUT')

    const long = validateAnalyzeRequest({ ...valid, description: 'a'.repeat(MAX_DESCRIPTION + 1) })
    expect(long.ok).toBe(false)

    // Whitespace does not count towards the minimum.
    const padded = validateAnalyzeRequest({ ...valid, description: `   ${'a'.repeat(MIN_DESCRIPTION - 1)}   ` })
    expect(padded.ok).toBe(false)
  })

  it('rejects control characters but allows newlines and tabs', () => {
    const withNull = validateAnalyzeRequest({ ...valid, description: `${valid.description}\u0000` })
    expect(withNull.ok).toBe(false)
    const withNewline = validateAnalyzeRequest({
      ...valid,
      description: `${valid.description}\nLine two\twith tab`,
    })
    expect(withNewline.ok).toBe(true)
  })

  it('rejects unsupported locale and city values', () => {
    const badLocale = validateAnalyzeRequest({ ...valid, locale: 'fr' })
    expect(badLocale.ok).toBe(false)
    if (!badLocale.ok) expect(badLocale.code).toBe('INVALID_INPUT')

    const badCity = validateAnalyzeRequest({ ...valid, cityKey: 'mumbai' })
    expect(badCity.ok).toBe(false)
    if (!badCity.ok) expect(badCity.code).toBe('INVALID_INPUT')
  })
})
