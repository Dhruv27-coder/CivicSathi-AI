/**
 * Server-side configuration, read only from environment variables.
 * Nothing here may be imported by browser code — `AI_API_KEY` must never
 * reach the client bundle.
 */

export type ProviderId = 'gemini' | 'cloudflare'

export interface ServerEnv {
  AI_PROVIDER?: string
  AI_MODEL?: string
  AI_API_KEY?: string
  AI_ENABLED?: string
  AI_DAILY_GLOBAL_LIMIT?: string
  CLOUDFLARE_ACCOUNT_ID?: string
  IP_HASH_SALT?: string
  NODE_ENV?: string
}

export interface ApiConfig {
  aiEnabled: boolean
  providerId: ProviderId | null
  model: string | null
  dailyLimit: number
  ipSalt: string
  nodeEnv: string
}

export const DEFAULT_DAILY_LIMIT = 30
export const MAX_DAILY_LIMIT = 500

export class ConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ConfigError'
  }
}

let localDevSalt: string | null = null

/**
 * Development-only salt generated at runtime. It is never a fixed public
 * constant, but keeps local runs working (and rate limiting stable within one
 * process) without a configured secret.
 */
function getLocalDevSalt(): string {
  if (localDevSalt) return localDevSalt
  try {
    localDevSalt = `local-dev-only-${crypto.randomUUID()}`
  } catch {
    localDevSalt = `local-dev-only-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2)}`
  }
  return localDevSalt
}

function parseProvider(value: string | undefined): ProviderId | null {
  const normalised = value?.trim().toLowerCase()
  if (normalised === 'gemini' || normalised === 'cloudflare') return normalised
  return null
}

function parseDailyLimit(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? '', 10)
  if (!Number.isFinite(parsed) || parsed < 1) return DEFAULT_DAILY_LIMIT
  return Math.min(parsed, MAX_DAILY_LIMIT)
}

export function readConfig(env: ServerEnv): ApiConfig {
  const nodeEnv = env.NODE_ENV?.trim() || 'development'
  const configuredSalt = env.IP_HASH_SALT?.trim()
  if (nodeEnv.toLowerCase() === 'production' && !configuredSalt) {
    throw new ConfigError('IP_HASH_SALT must be configured when NODE_ENV is production.')
  }

  return {
    // Kill switch: only the exact string "true" enables AI calls.
    aiEnabled: env.AI_ENABLED?.trim().toLowerCase() === 'true',
    providerId: parseProvider(env.AI_PROVIDER),
    model: env.AI_MODEL?.trim() || null,
    dailyLimit: parseDailyLimit(env.AI_DAILY_GLOBAL_LIMIT),
    ipSalt: configuredSalt || getLocalDevSalt(),
    nodeEnv,
  }
}
