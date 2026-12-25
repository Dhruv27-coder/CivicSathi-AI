import { describe, expect, it } from 'vitest'
import { RateLimiter } from '../api/_lib/rate-limit.ts'

describe('RateLimiter', () => {
  it('allows three requests per caller per minute, then blocks with a retry hint', () => {
    let now = Date.UTC(2026, 11, 22, 10, 0, 0)
    const limiter = new RateLimiter({ dailyLimit: 100, perIpPerMinute: 3, now: () => now })

    expect(limiter.check('caller-a').allowed).toBe(true)
    now += 1_000
    expect(limiter.check('caller-a').allowed).toBe(true)
    now += 1_000
    expect(limiter.check('caller-a').allowed).toBe(true)

    now += 1_000
    const blocked = limiter.check('caller-a')
    expect(blocked.allowed).toBe(false)
    if (!blocked.allowed) {
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0)
      expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(60)
    }

    // A different caller is unaffected.
    expect(limiter.check('caller-b').allowed).toBe(true)

    // After the minute window passes, the first caller is allowed again.
    now += 60_000
    expect(limiter.check('caller-a').allowed).toBe(true)
  })

  it('enforces the global daily cap across callers and resets at UTC midnight', () => {
    let now = Date.UTC(2026, 11, 22, 10, 0, 0)
    const limiter = new RateLimiter({ dailyLimit: 5, perIpPerMinute: 10, now: () => now })

    for (let i = 0; i < 5; i += 1) {
      expect(limiter.check(`caller-${i}`).allowed).toBe(true)
    }

    const blocked = limiter.check('caller-new')
    expect(blocked.allowed).toBe(false)
    if (!blocked.allowed) {
      // 10:00 UTC → 14 hours until the next UTC midnight.
      expect(blocked.retryAfterSeconds).toBe(14 * 3600)
    }

    now = Date.UTC(2026, 11, 23, 0, 0, 5)
    expect(limiter.check('caller-new').allowed).toBe(true)
  })

  it('never allows fewer than one request even if configured with zero', () => {
    const now = Date.UTC(2026, 11, 22, 10, 0, 0)
    const limiter = new RateLimiter({ dailyLimit: 0, perIpPerMinute: 0, now: () => now })
    expect(limiter.check('a').allowed).toBe(true)
    expect(limiter.check('a').allowed).toBe(false)
  })
})
