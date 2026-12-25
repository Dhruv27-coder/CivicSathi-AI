import { describe, expect, it } from 'vitest'
import { printDateFor } from '../src/features/report/print-date.ts'
import { formatDisplayDate } from '../src/lib/format.ts'

describe('print sheet date', () => {
  it('reads the current date at print time instead of freezing an earlier date', () => {
    // Local-time constructors keep this deterministic in any test timezone.
    const beforeMidnight = new Date(2026, 11, 23, 23, 59, 0)
    const afterMidnight = new Date(2026, 11, 24, 0, 0, 1)

    const first = printDateFor(beforeMidnight, 'en')
    const second = printDateFor(afterMidnight, 'en')

    expect(first.dateTime).toBe('2026-12-23')
    expect(second.dateTime).toBe('2026-12-24')
    expect(first.label).toBe(formatDisplayDate(beforeMidnight, 'en'))
    expect(second.label).toBe(formatDisplayDate(afterMidnight, 'en'))
    expect(first.label).not.toBe(second.label)
  })

  it('formats the same instant in each supported locale', () => {
    const instant = new Date(2026, 11, 24, 9, 30, 0)
    for (const locale of ['en', 'hi', 'mr'] as const) {
      const printed = printDateFor(instant, locale)
      expect(printed.dateTime).toBe('2026-12-24')
      expect(printed.label).toBe(formatDisplayDate(instant, locale))
      expect(printed.label.length).toBeGreaterThan(0)
    }
  })
})
