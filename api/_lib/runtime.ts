/**
 * Lazily-built, per-instance dependencies for the API handlers.
 *
 * Config is read once per warm instance. `resetRuntime()` exists so the dev
 * server can rebuild after `.env.local` is edited and so tests stay isolated.
 */

import { readConfig } from './env.ts'
import { createProvider } from './providers/index.ts'
import { RateLimiter } from './rate-limit.ts'
import type { AnalyzeDeps } from './analyze.ts'

let cached: AnalyzeDeps | null = null

export function getAnalyzeDeps(): AnalyzeDeps {
  if (cached) return cached
  const config = readConfig(process.env)
  cached = {
    config,
    provider: createProvider(config, process.env),
    limiter: new RateLimiter({ dailyLimit: config.dailyLimit }),
  }
  return cached
}

export function resetRuntime(): void {
  cached = null
}
