import type { Locale } from '../../shared/types.ts'
import { MESSAGES, type MessageKey } from '../i18n/messages.ts'

const INTL_LOCALES: Record<Locale, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
}

/** Replace `{name}` tokens in a localized template. Unknown tokens are kept. */
export function formatMessage(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match,
  )
}

export function toIntlLocale(locale: Locale): string {
  return INTL_LOCALES[locale]
}

export function formatNumber(value: number, locale: Locale): string {
  try {
    return new Intl.NumberFormat(toIntlLocale(locale)).format(value)
  } catch {
    return String(value)
  }
}

/** Parse an ISO date (YYYY-MM-DD) as a local calendar date, or any full date string. */
export function parseDateValue(value: Date | string): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  const trimmed = value.trim()
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (ymd) {
    const date = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]))
    return Number.isNaN(date.getTime()) ? null : date
  }
  const parsed = new Date(trimmed)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function formatDisplayDate(value: Date | string, locale: Locale): string {
  const date = parseDateValue(value)
  if (!date) return typeof value === 'string' ? value : ''
  try {
    return new Intl.DateTimeFormat(toIntlLocale(locale), { dateStyle: 'long' }).format(date)
  } catch {
    return date.toISOString().slice(0, 10)
  }
}

function unit(locale: Locale, key: MessageKey, count: number): string {
  return formatMessage(MESSAGES[locale][key], { n: formatNumber(count, locale) })
}

/** Human-readable wait from a number of seconds, localized. */
export function formatDuration(totalSeconds: number, locale: Locale): string {
  const safe = Number.isFinite(totalSeconds) ? Math.ceil(totalSeconds) : 1
  const seconds = Math.max(1, safe)

  if (seconds < 60) {
    return unit(locale, seconds === 1 ? 'time.second' : 'time.seconds', seconds)
  }

  const totalMinutes = Math.ceil(seconds / 60)
  if (totalMinutes < 60) {
    return unit(locale, totalMinutes === 1 ? 'time.minute' : 'time.minutes', totalMinutes)
  }

  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  const hourPart = unit(locale, hours === 1 ? 'time.hour' : 'time.hours', hours)
  if (minutes === 0) return hourPart
  const minutePart = unit(locale, minutes === 1 ? 'time.minute' : 'time.minutes', minutes)
  return formatMessage(MESSAGES[locale]['time.pair'], { a: hourPart, b: minutePart })
}
