/**
 * Request validation for `POST /api/analyze-issue`.
 *
 * Server-side validation is the control; client-side checks are only for UX.
 * Consent is checked before anything else that costs money or sends data.
 */

import type { AnalyzeRequest, ApiErrorCode, CityKey, Locale } from './types.ts'
import { CITY_KEYS, LOCALES } from './types.ts'
import { hasForbiddenControlChars } from './text.ts'

export const MIN_DESCRIPTION = 10
export const MAX_DESCRIPTION = 2000

const ALLOWED_KEYS = new Set(['description', 'locale', 'cityKey', 'consentAccepted'])

export type RequestValidation =
  | { ok: true; value: AnalyzeRequest }
  | { ok: false; code: ApiErrorCode; message: string }

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function validateAnalyzeRequest(input: unknown): RequestValidation {
  if (!isPlainObject(input)) {
    return { ok: false, code: 'INVALID_INPUT', message: 'Request body must be a JSON object.' }
  }

  // Consent first: the free-tier privacy condition is enforced in code, not UI copy.
  if (input.consentAccepted !== true) {
    return {
      ok: false,
      code: 'CONSENT_REQUIRED',
      message: 'AI processing consent is required. Tick the consent box and try again.',
    }
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_KEYS.has(key)) {
      return { ok: false, code: 'INVALID_INPUT', message: `Unknown field: ${key}.` }
    }
  }

  const { description, locale, cityKey } = input

  if (typeof description !== 'string') {
    return { ok: false, code: 'INVALID_INPUT', message: 'Description is required.' }
  }
  if (hasForbiddenControlChars(description)) {
    return { ok: false, code: 'INVALID_INPUT', message: 'Description contains unsupported characters.' }
  }

  const trimmed = description.replace(/\r\n/g, '\n').trim()
  if (trimmed.length < MIN_DESCRIPTION) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: `Description must be at least ${MIN_DESCRIPTION} characters.`,
    }
  }
  if (trimmed.length > MAX_DESCRIPTION) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: `Description must be ${MAX_DESCRIPTION} characters or fewer.`,
    }
  }

  if (typeof locale !== 'string' || !LOCALES.includes(locale as Locale)) {
    return { ok: false, code: 'INVALID_INPUT', message: 'Language must be one of: en, hi, mr.' }
  }

  if (typeof cityKey !== 'string' || !CITY_KEYS.includes(cityKey as CityKey)) {
    return { ok: false, code: 'INVALID_INPUT', message: 'City must be one of: nashik, other.' }
  }

  return {
    ok: true,
    value: {
      description: trimmed,
      locale: locale as Locale,
      cityKey: cityKey as CityKey,
      consentAccepted: true,
    },
  }
}
