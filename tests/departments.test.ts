import { describe, expect, it } from 'vitest'
import {
  CATEGORIES,
  DATA_LAST_VERIFIED,
  allDepartmentNames,
  categoryPromptList,
  getCategoryLabel,
  isCategoryKey,
  resolveRouting,
} from '../shared/departments.ts'
import { CATEGORY_KEYS, CITY_KEYS, LOCALES, type Locale } from '../shared/types.ts'

const ALLOWED_URLS = new Set([
  'https://nmc.gov.in/home/getfrontpage/8/11/M',
  'http://grievance.nmcutilities.in',
  'https://grievances.maharashtra.gov.in/en',
])

const LOCALES_WITH_LABEL: Locale[] = [...LOCALES]

describe('department table', () => {
  it('covers every closed category key exactly once', () => {
    expect(CATEGORIES.map((category) => category.key).sort()).toEqual([...CATEGORY_KEYS].sort())
    expect(new Set(CATEGORIES.map((category) => category.key)).size).toBe(CATEGORY_KEYS.length)
  })

  it('every category resolves fully for every city and locale', () => {
    for (const category of CATEGORIES) {
      for (const cityKey of CITY_KEYS) {
        for (const locale of LOCALES_WITH_LABEL) {
          const routing = resolveRouting(category.key, cityKey, locale)
          expect(routing.departmentName.length).toBeGreaterThan(3)
          expect(routing.officeHint.length).toBeGreaterThan(5)
          expect(routing.reportingSteps.length).toBeGreaterThanOrEqual(3)
          expect(routing.checklist.length).toBeGreaterThanOrEqual(3)
          expect(routing.escalation.length).toBeGreaterThan(10)
          expect(routing.categoryLabel).toBe(getCategoryLabel(category.key, locale))
          expect(routing.lastVerified).toBe(DATA_LAST_VERIFIED)
          expect(routing.sourceRefs.length).toBeGreaterThan(0)
          expect(routing.reportingSteps.every((step) => step.trim().length > 0)).toBe(true)
          expect(routing.checklist.every((item) => item.trim().length > 0)).toBe(true)
        }
      }
    }
  })

  it('only ever cites curated official URLs', () => {
    for (const category of CATEGORIES) {
      for (const cityKey of CITY_KEYS) {
        const routing = resolveRouting(category.key, cityKey, 'en')
        if (routing.filingChannel.url) expect(ALLOWED_URLS.has(routing.filingChannel.url)).toBe(true)
        for (const source of routing.sourceRefs) {
          expect(ALLOWED_URLS.has(source.url)).toBe(true)
        }
      }
    }
  })

  it('Nashik street lighting cites the verified smart street light helpline', () => {
    const routing = resolveRouting('street_lighting', 'nashik', 'en')
    expect(routing.isGenericFallback).toBe(false)
    expect(routing.departmentName).toContain('Electrical Department')
    expect(routing.reportingSteps.join(' ')).toContain('1800 2677 953')
    expect(routing.filingChannel.url).toBe('http://grievance.nmcutilities.in')
  })

  it('Nashik solid waste uses the verified Marathi department name', () => {
    const routing = resolveRouting('solid_waste', 'nashik', 'mr')
    expect(routing.departmentName).toContain('घनकचरा व्यवस्थापन विभाग')
  })

  it('other cities fall back to generic state guidance and say so', () => {
    const routing = resolveRouting('drainage', 'other', 'en')
    expect(routing.isGenericFallback).toBe(true)
    expect(routing.filingChannel.url).toBe('https://grievances.maharashtra.gov.in/en')
    expect(routing.reportingSteps.join(' ')).toContain('Aaple Sarkar')
    expect(routing.sourceRefs).toHaveLength(1)
  })

  it('keeps the model prompt in sync with the closed category list', () => {
    const promptList = categoryPromptList()
    for (const key of CATEGORY_KEYS) {
      expect(promptList).toContain(`- ${key}:`)
    }
    expect(isCategoryKey('drainage')).toBe(true)
    expect(isCategoryKey('electricity')).toBe(false)
  })

  it('exposes every localised department name for the output lint', () => {
    const names = allDepartmentNames()
    expect(names).toContain('Drainage Department, Nashik Municipal Corporation')
    expect(new Set(names).size).toBe(names.length)
  })
})
