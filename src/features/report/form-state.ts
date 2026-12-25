/**
 * Pure form error, validation and rate-limit state helpers.
 *
 * Kept free of React and DOM APIs so the countdown and validation transitions
 * can be unit-tested directly in Node.
 */

import { MAX_DESCRIPTION, MIN_DESCRIPTION } from '../../../shared/validate-request.ts'
import type { ClientErrorCode } from '../../lib/api.ts'

export type FieldError = 'min' | 'max' | null

export interface RateLimitDeadline {
  retryAfterSeconds: number | null
  rateLimitUntil: number | null
}

export const NO_RATE_LIMIT: RateLimitDeadline = {
  retryAfterSeconds: null,
  rateLimitUntil: null,
}

export interface AttemptErrorState {
  errorCode: ClientErrorCode | null
  rateLimit: RateLimitDeadline
}

export const NO_ATTEMPT_ERROR: AttemptErrorState = {
  errorCode: null,
  rateLimit: NO_RATE_LIMIT,
}

/** Preserve the exact server wait in seconds; ignore unusable values. */
export function normalizeRetryAfterSeconds(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null
  return Math.ceil(value)
}

export function createRateLimitDeadline(
  retryAfterSeconds: unknown,
  now: number,
): RateLimitDeadline {
  const seconds = normalizeRetryAfterSeconds(retryAfterSeconds)
  if (seconds === null) return NO_RATE_LIMIT
  return {
    retryAfterSeconds: seconds,
    rateLimitUntil: now + seconds * 1000,
  }
}

/** Derive the displayed wait from the live countdown, never from a stale snapshot. */
export function remainingRateLimitSeconds(rateLimit: RateLimitDeadline, now: number): number {
  if (rateLimit.rateLimitUntil === null || now >= rateLimit.rateLimitUntil) return 0
  return Math.max(1, Math.ceil((rateLimit.rateLimitUntil - now) / 1000))
}

/** Drop both the countdown and the stored retry value once the deadline passes. */
export function expireRateLimitDeadline(
  rateLimit: RateLimitDeadline,
  now: number,
): RateLimitDeadline {
  if (rateLimit.rateLimitUntil === null || now < rateLimit.rateLimitUntil) return rateLimit
  return NO_RATE_LIMIT
}

export function expireAttemptError(state: AttemptErrorState, now: number): AttemptErrorState {
  const rateLimit = expireRateLimitDeadline(state.rateLimit, now)
  if (rateLimit === state.rateLimit) return state
  return { ...state, rateLimit }
}

export function requestFailureState(
  code: ClientErrorCode,
  retryAfterSeconds: unknown,
  now: number,
): AttemptErrorState {
  if (code !== 'RATE_LIMITED') {
    return { errorCode: code, rateLimit: NO_RATE_LIMIT }
  }
  return {
    errorCode: code,
    rateLimit: createRateLimitDeadline(retryAfterSeconds, now),
  }
}

export function validateDescriptionDraft(description: string):
  | { ok: true; trimmed: string; fieldError: null }
  | { ok: false; trimmed: null; fieldError: Exclude<FieldError, null> } {
  const trimmed = description.trim()
  if (trimmed.length < MIN_DESCRIPTION) {
    return { ok: false, trimmed: null, fieldError: 'min' }
  }
  if (trimmed.length > MAX_DESCRIPTION) {
    return { ok: false, trimmed: null, fieldError: 'max' }
  }
  return { ok: true, trimmed, fieldError: null }
}

export interface ValidationAttempt {
  state: AttemptErrorState
  trimmed: string | null
  fieldError: FieldError
}

/**
 * Run validation for a submission attempt. A validation failure clears any
 * previous server-side error so old messages cannot linger beside the field
 * error; a valid draft leaves earlier state for the caller's next transition.
 */
export function beginValidation(
  previous: AttemptErrorState,
  description: string,
): ValidationAttempt {
  const draft = validateDescriptionDraft(description)
  if (!draft.ok) {
    return {
      state: NO_ATTEMPT_ERROR,
      trimmed: null,
      fieldError: draft.fieldError,
    }
  }
  return {
    state: previous,
    trimmed: draft.trimmed,
    fieldError: null,
  }
}
