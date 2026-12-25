/**
 * Google Gemini provider (generateContent REST API).
 *
 * Uses `responseMimeType: application/json` plus `responseSchema` so the model
 * is constrained to the exact shape we parse. The API key travels in the
 * `x-goog-api-key` header, never in the URL, so it cannot leak through a
 * request line in a proxy log.
 */

import { GEMINI_RESPONSE_SCHEMA } from '../prompt.ts'
import {
  ProviderError,
  abortError,
  isAbortError,
  raceWithAbort,
  readResponseText,
  redact,
  safeResponseText,
  type AiProvider,
  type FetchLike,
  type ProviderInput,
  type ProviderOutput,
} from './types.ts'

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite'
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models'

/** Retry only upstream capacity failures, never client or policy errors. */
const MAX_503_RETRIES = 2
const RETRY_BASE_DELAY_MS = 500

interface GeminiPart {
  text?: string
}

interface GeminiCandidate {
  content?: { parts?: GeminiPart[] }
  finishReason?: string
}

interface GeminiResponse {
  candidates?: GeminiCandidate[]
  promptFeedback?: { blockReason?: string }
  error?: { message?: string; status?: string }
}

export interface GeminiOptions {
  apiKey: string
  model?: string
  fetchImpl?: FetchLike
}

export class GeminiProvider implements AiProvider {
  readonly id = 'gemini'
  readonly model: string
  private readonly apiKey: string
  private readonly fetchImpl: FetchLike

  constructor(options: GeminiOptions) {
    this.apiKey = options.apiKey
    this.model = options.model?.trim() || DEFAULT_GEMINI_MODEL
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  async generate(input: ProviderInput): Promise<ProviderOutput> {
    const body = {
      systemInstruction: { parts: [{ text: input.system }] },
      contents: [{ role: 'user', parts: [{ text: input.user }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: input.maxOutputTokens,
        responseMimeType: 'application/json',
        responseSchema: GEMINI_RESPONSE_SCHEMA,
        // Gemini 3.5 Flash Lite rejects thinkingBudget; it accepts thinkingLevel,
        // and minimal thinking keeps long Devanagari drafts from being truncated
        // while the task is structured rewriting, not deep reasoning.
        thinkingConfig: { thinkingLevel: 'MINIMAL' },
      },
      // The complaint is not a chat; disable the conversational safety filters
      // that would otherwise truncate a legitimate civic complaint.
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
      ],
    }

    const url = `${ENDPOINT}/${encodeURIComponent(this.model)}:generateContent`
    const deadline = Date.now() + input.timeoutMs
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), input.timeoutMs)
    const signal = controller.signal
    let retries = 0

    try {
      let response: Response

      for (let attempt = 0; ; attempt += 1) {
        if (signal.aborted || deadline - Date.now() <= 0) {
          throw timeoutError(retries)
        }
        // attempt 0 is the initial request; later attempts are retries.
        if (attempt > 0) retries = attempt

        try {
          response = await this.fetchImpl(url, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'x-goog-api-key': this.apiKey,
            },
            body: JSON.stringify(body),
            signal,
          })
        } catch (error) {
          if (isAbortError(error) || signal.aborted) {
            throw timeoutError(retries)
          }
          throw new ProviderError('unavailable', 'Could not reach the AI provider.', {
            detail: error instanceof Error ? error.message : String(error),
            retries,
          })
        }

        if (response.status === 503 && attempt < MAX_503_RETRIES) {
          const delayMs = retryDelayMs(attempt, response.headers.get('retry-after'), Date.now())
          // Only retry if the wait leaves time inside the caller's overall budget.
          if (delayMs < deadline - Date.now()) {
            await discardResponseBody(response, signal)
            await sleep(delayMs, signal)
            continue
          }
        }

        break
      }

      if (response.status === 429) {
        throw new ProviderError('rate_limited', 'The AI provider rate limit was reached.', {
          status: 429,
          retries,
        })
      }
      if (!response.ok) {
        let detail = ''
        try {
          detail = await safeResponseText(response, signal)
        } catch {
          throw timeoutError(retries)
        }
        throw new ProviderError('unavailable', 'The AI provider returned an error.', {
          status: response.status,
          detail: redact(detail),
          retries,
        })
      }

      let raw: string
      try {
        raw = await readResponseText(response, signal)
      } catch (error) {
        if (isAbortError(error) || signal.aborted) throw timeoutError(retries)
        throw new ProviderError('bad_response', 'The AI provider returned unreadable JSON.', {
          retries,
        })
      }

      let payload: GeminiResponse | null
      try {
        payload = JSON.parse(raw) as GeminiResponse | null
      } catch {
        payload = null
      }
      if (!payload) {
        throw new ProviderError('bad_response', 'The AI provider returned unreadable JSON.', {
          retries,
        })
      }

      if (payload.promptFeedback?.blockReason) {
        throw new ProviderError('content_rejected', 'The AI provider refused to answer this request.', {
          detail: `blocked:${payload.promptFeedback.blockReason}`,
          retries,
        })
      }

      const candidate = payload.candidates?.[0]
      if (candidate?.finishReason === 'MAX_TOKENS') {
        throw new ProviderError('bad_response', 'The AI provider ran out of output space.', {
          detail: 'finish:MAX_TOKENS',
          retries,
        })
      }
      const text = (candidate?.content?.parts ?? [])
        .map((part) => part.text ?? '')
        .join('')
        .trim()

      if (!text) {
        throw new ProviderError('bad_response', 'The AI provider returned an empty answer.', {
          detail: candidate?.finishReason ? `finish:${candidate.finishReason}` : undefined,
          retries,
        })
      }

      return { text, model: this.model, retries }
    } catch (error) {
      if (error instanceof ProviderError) throw error
      if (isAbortError(error) || signal.aborted) throw timeoutError(retries)
      throw error
    } finally {
      clearTimeout(timer)
    }
  }
}

function timeoutError(retries = 0): ProviderError {
  return new ProviderError('timeout', 'The AI provider did not respond in time.', { retries })
}

function parseRetryAfterMs(header: string | null, nowMs: number): number | null {
  if (!header) return null
  const value = header.trim()
  if (!value) return null

  if (/^\+?\d+(\.\d+)?$/.test(value)) {
    const ms = Math.ceil(Number(value) * 1000)
    return Number.isFinite(ms) ? ms : Number.MAX_SAFE_INTEGER
  }
  if (/^[+-]?\d+(\.\d+)?$/.test(value)) return null

  const dateMs = Date.parse(value)
  if (Number.isNaN(dateMs)) return null
  return Math.max(0, dateMs - nowMs)
}

function retryDelayMs(attempt: number, retryAfterHeader: string | null, nowMs: number): number {
  const backoffMs = RETRY_BASE_DELAY_MS * 2 ** attempt
  const retryAfter = parseRetryAfterMs(retryAfterHeader, nowMs)
  return retryAfter === null ? backoffMs : Math.max(retryAfter, backoffMs)
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason ?? abortError())
      return
    }
    const onAbort = (): void => {
      clearTimeout(timer)
      reject(signal.reason ?? abortError())
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

async function discardResponseBody(response: Response, signal: AbortSignal): Promise<void> {
  try {
    if (response.body) await raceWithAbort(response.body.cancel(), signal)
  } catch (error) {
    // Cancelling an abandoned response body is best-effort, but an abort still
    // has to end the provider call instead of being swallowed.
    if (signal.aborted || isAbortError(error)) throw error
  }
}
