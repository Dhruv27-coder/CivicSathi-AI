import { describe, expect, it } from 'vitest'
import {
  beginValidation,
  expireAttemptError,
  NO_ATTEMPT_ERROR,
  NO_RATE_LIMIT,
  remainingRateLimitSeconds,
  requestFailureState,
} from '../src/features/report/form-state.ts'

const START = 1_000_000

describe('form rate-limit countdown state', () => {
  it('uses the actual backend retryAfterSeconds value and derives the displayed wait from the countdown', () => {
    const state = requestFailureState('RATE_LIMITED', 137, START)
    expect(state.errorCode).toBe('RATE_LIMITED')
    expect(state.rateLimit).toEqual({
      retryAfterSeconds: 137,
      rateLimitUntil: START + 137_000,
    })
    expect(remainingRateLimitSeconds(state.rateLimit, START)).toBe(137)
    expect(remainingRateLimitSeconds(state.rateLimit, START + 60_100)).toBe(77)
    expect(remainingRateLimitSeconds(state.rateLimit, START + 136_500)).toBe(1)
  })

  it('clears the stored wait and countdown when the deadline expires', () => {
    const state = requestFailureState('RATE_LIMITED', 45, START)
    expect(remainingRateLimitSeconds(state.rateLimit, START + 44_100)).toBe(1)

    const beforeExpiry = expireAttemptError(state, START + 44_999)
    expect(beforeExpiry).toEqual(state)
    expect(remainingRateLimitSeconds(beforeExpiry.rateLimit, START + 44_999)).toBe(1)

    const expired = expireAttemptError(state, START + 45_000)
    expect(expired.errorCode).toBe('RATE_LIMITED')
    expect(expired.rateLimit).toEqual(NO_RATE_LIMIT)
    expect(expired.rateLimit.retryAfterSeconds).toBeNull()
    expect(remainingRateLimitSeconds(expired.rateLimit, START + 45_000)).toBe(0)
    expect(remainingRateLimitSeconds(expired.rateLimit, START + 90_000)).toBe(0)
  })

  it('ignores unusable retry values and clears rate-limit state for other failures', () => {
    expect(requestFailureState('RATE_LIMITED', undefined, START).rateLimit).toEqual(NO_RATE_LIMIT)
    expect(requestFailureState('RATE_LIMITED', 0, START).rateLimit).toEqual(NO_RATE_LIMIT)
    expect(requestFailureState('RATE_LIMITED', '60', START).rateLimit).toEqual(NO_RATE_LIMIT)

    const unavailable = requestFailureState('AI_UNAVAILABLE', 60, START)
    expect(unavailable).toEqual({
      errorCode: 'AI_UNAVAILABLE',
      rateLimit: NO_RATE_LIMIT,
    })
  })
})

describe('form validation transitions', () => {
  it('clears a previous server error when a new validation attempt fails', () => {
    const previous = requestFailureState('AI_UNAVAILABLE', undefined, START)
    const invalid = beginValidation(previous, '   ')
    expect(invalid.trimmed).toBeNull()
    expect(invalid.fieldError).toBe('min')
    expect(invalid.state).toEqual(NO_ATTEMPT_ERROR)
    expect(invalid.state.errorCode).toBeNull()

    const previousTimeout = requestFailureState('TIMEOUT', undefined, START)
    const tooLong = beginValidation(previousTimeout, 'x'.repeat(10_000))
    expect(tooLong.fieldError).toBe('max')
    expect(tooLong.state).toEqual(NO_ATTEMPT_ERROR)

    const limited = requestFailureState('RATE_LIMITED', 30, START)
    const invalidDuringLimit = beginValidation(limited, 'short')
    expect(invalidDuringLimit.fieldError).toBe('min')
    expect(invalidDuringLimit.state).toEqual(NO_ATTEMPT_ERROR)
    expect(invalidDuringLimit.state.rateLimit).toEqual(NO_RATE_LIMIT)
  })

  it('leaves earlier state for the caller when the draft is valid', () => {
    const previous = requestFailureState('AI_UNAVAILABLE', undefined, START)
    const valid = beginValidation(previous, 'The drain has been overflowing for four days.')
    expect(valid.fieldError).toBeNull()
    expect(valid.trimmed).toBe('The drain has been overflowing for four days.')
    expect(valid.state).toEqual(previous)

    const limited = requestFailureState('RATE_LIMITED', 30, START)
    const validWhileLimited = beginValidation(
      limited,
      'The drain has been overflowing for four days.',
    )
    expect(validWhileLimited.fieldError).toBeNull()
    expect(validWhileLimited.state).toEqual(limited)
    expect(remainingRateLimitSeconds(validWhileLimited.state.rateLimit, START + 1000)).toBe(29)
  })
})
