import type { Locale } from '../../../shared/types.ts'
import { formatDisplayDate } from '../../lib/format.ts'

export interface PrintDateLabel {
  dateTime: string
  label: string
}

/** Format the date shown on the printed sheet from the print-time clock. */
export function printDateFor(now: Date, locale: Locale): PrintDateLabel {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return {
    dateTime: `${year}-${month}-${day}`,
    label: formatDisplayDate(now, locale),
  }
}
