/**
 * Best-effort in-memory rate limiting.
 *
 * Without a shared store, counters live per warm function instance, so a cold
 * start resets them. That is acceptable only because the global daily cap and
 * the provider's own quota bound total spend. Durable counters arrive with
 * Supabase (`ai_usage` + atomic RPC) if that phase is reached.
 */

export type LimitDecision = { allowed: true } | { allowed: false; retryAfterSeconds: number }

export interface RateLimiterOptions {
  dailyLimit: number
  perIpPerMinute?: number
  now?: () => number
}

const MINUTE_MS = 60_000
const MAX_TRACKED_CALLERS = 5_000

export class RateLimiter {
  private readonly dailyLimit: number
  private readonly perIpPerMinute: number
  private readonly now: () => number
  private day: string
  private globalCount = 0
  private readonly hits = new Map<string, number[]>()

  constructor(options: RateLimiterOptions) {
    this.dailyLimit = Math.max(1, Math.floor(options.dailyLimit))
    this.perIpPerMinute = Math.max(1, Math.floor(options.perIpPerMinute ?? 3))
    this.now = options.now ?? Date.now
    this.day = this.currentDay()
  }

  private currentDay(): string {
    return new Date(this.now()).toISOString().slice(0, 10)
  }

  /** Seconds until the next UTC midnight, when the daily counter resets. */
  private secondsUntilReset(): number {
    const now = this.now()
    const date = new Date(now)
    const nextMidnight = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + 1,
      0,
      0,
      0,
      0,
    )
    return Math.max(1, Math.ceil((nextMidnight - now) / 1000))
  }

  check(callerKey: string): LimitDecision {
    const now = this.now()
    const day = this.currentDay()
    if (day !== this.day) {
      this.day = day
      this.globalCount = 0
      this.hits.clear()
    }

    if (this.globalCount >= this.dailyLimit) {
      return { allowed: false, retryAfterSeconds: this.secondsUntilReset() }
    }

    const windowStart = now - MINUTE_MS
    const recent = (this.hits.get(callerKey) ?? []).filter((timestamp) => timestamp > windowStart)

    if (recent.length >= this.perIpPerMinute) {
      const oldest = recent[0] ?? now
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + MINUTE_MS - now) / 1000))
      return { allowed: false, retryAfterSeconds }
    }

    recent.push(now)
    this.hits.set(callerKey, recent)
    this.globalCount += 1

    if (this.hits.size > MAX_TRACKED_CALLERS) {
      for (const [key, timestamps] of this.hits) {
        const last = timestamps[timestamps.length - 1] ?? 0
        if (last <= windowStart) this.hits.delete(key)
      }
    }

    return { allowed: true }
  }
}
