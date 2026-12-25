/**
 * Cloudflare Workers AI provider (chat-completion style REST API).
 *
 * Kept as the documented backup path. It is not wired into the running app in
 * Phase 1 — the primary is Gemini — but the client is real, injectable and
 * covered by tests so switching is a config change, not a rewrite.
 */

import {
  ProviderError,
  isAbortError,
  readResponseText,
  redact,
  safeResponseText,
  type AiProvider,
  type FetchLike,
  type ProviderInput,
  type ProviderOutput,
} from './types.ts'

export const DEFAULT_CLOUDFLARE_MODEL = '@cf/meta/llama-3.1-8b-instruct'

export interface CloudflareOptions {
  apiToken: string
  accountId: string
  model?: string
  fetchImpl?: FetchLike
}

interface CloudflareResponse {
  result?: { response?: string }
  success?: boolean
  errors?: Array<{ message?: string }>
}

export class CloudflareProvider implements AiProvider {
  readonly id = 'cloudflare'
  readonly model: string
  private readonly apiToken: string
  private readonly accountId: string
  private readonly fetchImpl: FetchLike

  constructor(options: CloudflareOptions) {
    this.apiToken = options.apiToken
    this.accountId = options.accountId
    this.model = options.model?.trim() || DEFAULT_CLOUDFLARE_MODEL
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  async generate(input: ProviderInput): Promise<ProviderOutput> {
    const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
      this.accountId,
    )}/ai/run/${this.model
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/')}`

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), input.timeoutMs)
    const signal = controller.signal

    try {
      let response: Response
      try {
        response = await this.fetchImpl(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${this.apiToken}`,
          },
          body: JSON.stringify({
            messages: [
              { role: 'system', content: input.system },
              { role: 'user', content: input.user },
            ],
            temperature: 0.2,
            max_tokens: input.maxOutputTokens,
          }),
          signal,
        })
      } catch (error) {
        if (isAbortError(error) || signal.aborted) {
          throw timeoutError()
        }
        throw new ProviderError('unavailable', 'Could not reach the AI provider.', {
          detail: error instanceof Error ? error.message : String(error),
          retries: 0,
        })
      }

      if (response.status === 429) {
        throw new ProviderError('rate_limited', 'The AI provider rate limit was reached.', {
          status: 429,
          retries: 0,
        })
      }
      if (!response.ok) {
        let detail = ''
        try {
          detail = await safeResponseText(response, signal)
        } catch {
          throw timeoutError()
        }
        throw new ProviderError('unavailable', 'The AI provider returned an error.', {
          status: response.status,
          detail: redact(detail),
          retries: 0,
        })
      }

      let raw: string
      try {
        raw = await readResponseText(response, signal)
      } catch (error) {
        if (isAbortError(error) || signal.aborted) throw timeoutError()
        throw new ProviderError('bad_response', 'The AI provider returned unreadable JSON.', {
          retries: 0,
        })
      }

      let payload: CloudflareResponse | null
      try {
        payload = JSON.parse(raw) as CloudflareResponse | null
      } catch {
        payload = null
      }
      const text = payload?.result?.response?.trim() ?? ''

      if (!payload?.success || !text) {
        throw new ProviderError('bad_response', 'The AI provider returned an empty answer.', {
          detail: payload?.errors?.[0]?.message ? redact(payload.errors[0].message) : undefined,
          retries: 0,
        })
      }

      return { text, model: this.model, retries: 0 }
    } catch (error) {
      if (error instanceof ProviderError) throw error
      if (isAbortError(error) || signal.aborted) throw timeoutError()
      throw error
    } finally {
      clearTimeout(timer)
    }
  }
}

function timeoutError(): ProviderError {
  return new ProviderError('timeout', 'The AI provider did not respond in time.', { retries: 0 })
}
