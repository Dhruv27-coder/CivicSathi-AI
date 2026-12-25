import { describe, expect, it } from 'vitest'
import { EVAL_CASES, isExpectedCategory } from '../shared/eval-cases.ts'
import { CATEGORY_KEYS, LOCALES } from '../shared/types.ts'
import { MAX_DESCRIPTION, MIN_DESCRIPTION } from '../shared/validate-request.ts'

describe('evaluation set', () => {
  it('contains ten well-formed, uniquely identified cases', () => {
    expect(EVAL_CASES).toHaveLength(10)
    expect(new Set(EVAL_CASES.map((c) => c.id)).size).toBe(10)

    for (const evalCase of EVAL_CASES) {
      const length = evalCase.description.trim().length
      expect(length, evalCase.id).toBeGreaterThanOrEqual(MIN_DESCRIPTION)
      expect(length, evalCase.id).toBeLessThanOrEqual(MAX_DESCRIPTION)
      expect(LOCALES).toContain(evalCase.locale)
      expect(CATEGORY_KEYS).toContain(evalCase.expectedCategory)
      for (const alternative of evalCase.acceptableAlternatives ?? []) {
        expect(CATEGORY_KEYS).toContain(alternative)
      }
    }
  })

  it('covers every language, both city options and all seven categories', () => {
    expect(new Set(EVAL_CASES.map((c) => c.locale))).toEqual(new Set(LOCALES))
    expect(new Set(EVAL_CASES.map((c) => c.cityKey))).toEqual(new Set(['nashik', 'other']))
    expect(new Set(EVAL_CASES.map((c) => c.expectedCategory))).toEqual(new Set(CATEGORY_KEYS))
  })

  it('includes safety, injection and vague-input probes', () => {
    expect(EVAL_CASES.filter((c) => c.expectSafetyRisk).length).toBeGreaterThanOrEqual(3)
    expect(EVAL_CASES.filter((c) => c.containsInjection)).toHaveLength(1)
    expect(EVAL_CASES.filter((c) => c.expectLowConfidence)).toHaveLength(1)
  })

  it('accepts the expected category and listed alternatives only', () => {
    const other = EVAL_CASES.find((c) => c.id === 'other-en')!
    expect(isExpectedCategory(other, 'other')).toBe(true)
    expect(isExpectedCategory(other, 'roads')).toBe(true)
    expect(isExpectedCategory(other, 'drainage')).toBe(false)
  })
})
