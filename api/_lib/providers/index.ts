/** Provider factory. Only server code may import this module. */

import type { ApiConfig } from '../env.ts'
import { CloudflareProvider } from './cloudflare.ts'
import { GeminiProvider } from './gemini.ts'
import type { AiProvider } from './types.ts'

export interface ProviderEnv {
  AI_API_KEY?: string
  /** Accepted as a convenience alias when `AI_PROVIDER=gemini` (matches the spike script). */
  GEMINI_API_KEY?: string
  GOOGLE_API_KEY?: string
  CLOUDFLARE_ACCOUNT_ID?: string
}

/**
 * Build the configured provider, or `null` when the environment is incomplete.
 *
 * `null` is not an error at import time — the handler turns it into a clear
 * `AI_UNAVAILABLE` response so a misconfigured deployment fails loudly but
 * safely instead of throwing at boot.
 */
export function createProvider(config: ApiConfig, env: ProviderEnv): AiProvider | null {
  if (!config.providerId || !config.model) return null

  if (config.providerId === 'gemini') {
    const apiKey = env.AI_API_KEY || env.GEMINI_API_KEY || env.GOOGLE_API_KEY
    if (!apiKey) return null
    return new GeminiProvider({ apiKey, model: config.model })
  }

  if (config.providerId === 'cloudflare') {
    if (!env.AI_API_KEY || !env.CLOUDFLARE_ACCOUNT_ID) return null
    return new CloudflareProvider({
      apiToken: env.AI_API_KEY,
      accountId: env.CLOUDFLARE_ACCOUNT_ID,
      model: config.model,
    })
  }

  return null
}

export { GeminiProvider, CloudflareProvider }
export type { AiProvider }
