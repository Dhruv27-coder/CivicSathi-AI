import { describe, expect, it } from 'vitest'
import { resolveRouting } from '../shared/departments.ts'
import type { AnalyzeData } from '../shared/types.ts'
import {
  buildComplaintText,
  provenanceKind,
} from '../src/features/report/report-format.ts'
import {
  getOutcomeComplaint,
  isStoredOutcome,
  STORAGE_VERSION,
  withOutcomeComplaint,
  type StoredAiOutcome,
  type StoredManualOutcome,
} from '../src/features/report/result-storage.ts'
import {
  formatDisplayDate,
  formatDuration,
  formatMessage,
  parseDateValue,
} from '../src/lib/format.ts'

function makeAiOutcome(): StoredAiOutcome {
  const data: AnalyzeData = {
    analysis: {
      categoryKey: 'drainage',
      issueSummary: 'A drain has been overflowing for four days.',
      severity: 'high',
      safetyRisk: null,
      imageUsable: true,
      confidence: 'high',
      missingInformation: ['The date you first noticed it'],
    },
    complaint: {
      title: 'Overflowing drain on College Road',
      body: 'The drain has been overflowing for four days.',
      requestedAction: 'Please clear the drain.',
    },
    routing: resolveRouting('drainage', 'nashik', 'en'),
  }
  return {
    version: STORAGE_VERSION,
    kind: 'ai',
    id: 'ai-1',
    input: {
      description: 'The drain outside the school gate has been overflowing for four days.',
      locale: 'en',
      cityKey: 'nashik',
      categoryKey: 'drainage',
    },
    data,
    editedByUser: false,
    createdAt: '2026-12-22T10:00:00.000Z',
  }
}

describe('frontend formatting helpers', () => {
  it('replaces named placeholders and keeps unknown tokens', () => {
    expect(formatMessage('At least {min} of {max}.', { min: 10, max: 2000 })).toBe(
      'At least 10 of 2000.',
    )
    expect(formatMessage('Hello {name}', {})).toBe('Hello {name}')
    expect(formatMessage('{a} {b}', { a: 'one', b: '{a}' })).toBe('one {a}')
  })

  it('formats durations with localized units', () => {
    expect(formatDuration(1, 'en')).toBe('1 second')
    expect(formatDuration(45, 'en')).toBe('45 seconds')
    expect(formatDuration(60, 'en')).toBe('1 minute')
    expect(formatDuration(125, 'en')).toBe('3 minutes')
    expect(formatDuration(3600, 'en')).toBe('1 hour')
    expect(formatDuration(3660, 'en')).toBe('1 hour 1 minute')
    expect(formatDuration(86400, 'en')).toBe('24 hours')
    expect(formatDuration(120, 'hi')).toContain('मिनट')
    expect(formatDuration(120, 'mr')).toContain('मिनिट')
  })

  it('formats ISO calendar dates as the same local day', () => {
    const parsed = parseDateValue('2026-12-22')
    expect(parsed?.getFullYear()).toBe(2026)
    expect(parsed?.getMonth()).toBe(11)
    expect(parsed?.getDate()).toBe(22)
    expect(formatDisplayDate('2026-12-22', 'en')).toContain('2026')
    expect(formatDisplayDate('2026-12-22', 'hi').length).toBeGreaterThan(0)
    expect(formatDisplayDate('not-a-date', 'en')).toBe('not-a-date')
  })
})

describe('provenance and complaint text helpers', () => {
  it('keeps provenance truthful', () => {
    expect(provenanceKind('ai', false)).toBe('ai')
    expect(provenanceKind('ai', true)).toBe('ai-edited')
    expect(provenanceKind('manual', false)).toBe('manual')
    expect(provenanceKind('manual', true)).toBe('manual')
  })

  it('builds copy text from the current complaint fields', () => {
    const complaint = {
      title: 'Title',
      body: 'Line one\n\nLine two',
      requestedAction: 'Act now.',
    }
    expect(buildComplaintText(complaint)).toBe('Title\n\nLine one\n\nLine two\n\nAct now.')
  })

  it('updates the edited complaint for AI and manual outcomes', () => {
    const ai = makeAiOutcome()
    const next = { title: 'Edited', body: 'Edited body', requestedAction: 'Edited action' }
    const updatedAi = withOutcomeComplaint(ai, next)
    expect(updatedAi.kind).toBe('ai')
    expect(updatedAi.editedByUser).toBe(true)
    expect(getOutcomeComplaint(updatedAi)).toEqual(next)
    expect(updatedAi.id).toBe(ai.id)
    expect(isStoredOutcome(updatedAi)).toBe(true)

    const manual = {
      ...ai,
      kind: 'manual' as const,
    }
    // A manual record needs routing + complaint and no AI data.
    const manualOutcome: StoredManualOutcome = {
      version: STORAGE_VERSION,
      kind: 'manual',
      id: 'manual-1',
      input: ai.input,
      routing: ai.data.routing,
      complaint: ai.data.complaint,
      editedByUser: false,
      createdAt: ai.createdAt,
    }
    const updatedManual = withOutcomeComplaint(manualOutcome, next)
    expect(updatedManual.kind).toBe('manual')
    expect(updatedManual.editedByUser).toBe(true)
    expect(getOutcomeComplaint(updatedManual)).toEqual(next)
    expect(isStoredOutcome(updatedManual)).toBe(true)
    expect(isStoredOutcome(manual)).toBe(false)
  })
})

describe('isStoredOutcome strict guards', () => {
  it('accepts a valid AI outcome and rejects corrupted variants', () => {
    const ai = makeAiOutcome()
    expect(isStoredOutcome(ai)).toBe(true)
    expect(isStoredOutcome({ ...ai, version: 1 })).toBe(false)
    expect(isStoredOutcome({ ...ai, kind: 'manual' })).toBe(false)
    expect(isStoredOutcome({ ...ai, version: 2, meta: { requestId: 'req-1' } })).toBe(false)
    expect(isStoredOutcome({ ...ai, meta: { provider: 'gemini', aiGenerated: true } })).toBe(true)
    expect(
      isStoredOutcome({
        ...ai,
        data: { ...ai.data, routing: { ...ai.data.routing, reportingSteps: [1, 2] } },
      }),
    ).toBe(false)
    expect(
      isStoredOutcome({
        ...ai,
        data: {
          ...ai.data,
          routing: {
            ...ai.data.routing,
            filingChannel: { ...ai.data.routing.filingChannel, url: 'javascript:alert(1)' },
          },
        },
      }),
    ).toBe(false)
    expect(isStoredOutcome({ ...ai, input: { ...ai.input, locale: 'fr' } })).toBe(false)
    expect(isStoredOutcome(null)).toBe(false)
    expect(isStoredOutcome('text')).toBe(false)
  })
})
