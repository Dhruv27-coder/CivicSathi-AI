import { describe, expect, it } from 'vitest'
import { getCategoryLabel, resolveRouting } from '../shared/departments.ts'
import { buildManualOutcome } from '../src/features/report/manual-template.ts'
import {
  isStoredOutcome,
  STORAGE_VERSION,
} from '../src/features/report/result-storage.ts'

const base = {
  description:
    '  The drain outside the school gate on College Road has been overflowing for four days.  ',
  locale: 'en' as const,
  cityKey: 'nashik' as const,
  categoryKey: 'drainage' as const,
}

describe('buildManualOutcome', () => {
  it('builds a plain manual template with no AI fields', () => {
    const outcome = buildManualOutcome(base, {
      id: 'manual-1',
      now: '2026-12-22T10:00:00.000Z',
    })

    expect(outcome.kind).toBe('manual')
    expect(outcome.version).toBe(STORAGE_VERSION)
    expect(outcome.id).toBe('manual-1')
    expect(outcome.createdAt).toBe('2026-12-22T10:00:00.000Z')
    expect(outcome.editedByUser).toBe(false)
    expect(outcome.input.description).toBe(base.description.trim())
    expect(outcome.complaint.title).toContain(getCategoryLabel('drainage', 'en'))
    expect(outcome.complaint.body).toContain(base.description.trim())
    expect(outcome.complaint.requestedAction.length).toBeGreaterThan(10)
    expect(outcome.routing).toEqual(resolveRouting('drainage', 'nashik', 'en'))
    expect('data' in outcome).toBe(false)
    expect('meta' in outcome).toBe(false)
    expect(JSON.stringify(outcome)).not.toContain('aiGenerated')
    expect(isStoredOutcome(outcome)).toBe(true)
  })

  it('localizes template copy in Hindi and Marathi', () => {
    for (const locale of ['hi', 'mr'] as const) {
      const outcome = buildManualOutcome({ ...base, locale }, { id: `manual-${locale}` })
      const label = getCategoryLabel('drainage', locale)
      expect(outcome.complaint.title).toContain(label)
      expect(outcome.complaint.body).toContain(label)
      expect(outcome.complaint.body).toContain(base.description.trim())
      expect(outcome.complaint.requestedAction.length).toBeGreaterThan(10)
      expect(outcome.routing.departmentName).toBe(
        resolveRouting('drainage', 'nashik', locale).departmentName,
      )
      expect(isStoredOutcome(outcome)).toBe(true)
    }
  })

  it('falls back safely for an unknown category or city', () => {
    const outcome = buildManualOutcome(
      {
        description: 'Garbage has not been collected on our street for a week.',
        locale: 'en',
        cityKey: 'pune' as never,
        categoryKey: 'electricity' as never,
      },
      { id: 'manual-unknown' },
    )

    expect(outcome.input.categoryKey).toBe('other')
    expect(outcome.input.cityKey).toBe('other')
    expect(outcome.routing.isGenericFallback).toBe(true)
    expect(outcome.routing.categoryLabel).toBe(getCategoryLabel('other', 'en'))
    expect(isStoredOutcome(outcome)).toBe(true)
  })

  it('uses the generic routing table for non-Nashik cities', () => {
    const outcome = buildManualOutcome({ ...base, cityKey: 'other' }, { id: 'manual-other' })
    expect(outcome.routing.isGenericFallback).toBe(true)
    expect(outcome.routing).toEqual(resolveRouting('drainage', 'other', 'en'))
  })
})
