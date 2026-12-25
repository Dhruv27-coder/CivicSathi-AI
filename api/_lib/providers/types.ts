/** Provider-agnostic interface used by the analyze handler and by tests. */

export type ProviderErrorKind =
  | 'rate_limited'
  | 'timeout'
  | 'unavailable'
  | 'bad_response'
  | 'content_rejected'

export class ProviderError extends Error {
  readonly kind: ProviderErrorKind
  readonly status: number | undefined
  /** Server-side only. Never returned to the client. */
  readonly detail: string | undefined
  /** Number of retries performed before this failure, when the provider tracks it. */
  readonly retries: number | undefined

  constructor(
    kind: ProviderErrorKind,
    message: string,
    options: { status?: number; detail?: string; retries?: number } = {},
  ) {
    super(message)
    this.name = 'ProviderError'
    this.kind = kind
    this.status = options.status
    this.detail = options.detail
    this.retries = options.retries
  }
}

export interface ProviderInput {
  system: string
  user: string
  maxOutputTokens: number
  timeoutMs: number
}

export interface ProviderOutput {
  text: string
  model: string
  inputTokens?: number
  outputTokens?: number
  /** Number of retries performed before this response, when the provider tracks it. */
  retries?: number
}

export interface AiProvider {
  readonly id: string
  readonly model: string
  generate(input: ProviderInput): Promise<ProviderOutput>
}

export type FetchLike = typeof fetch

/** Strip anything that looks like a key from text that may reach a log. */
export function redact(text: string): string {
  return text
    .replace(/key=[^&\s"']+/gi, 'key=[redacted]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]')
    .slice(0, 300)
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}

/** AbortError-shaped error used when a provider deadline expires mid-operation. */
export function abortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError')
}

/**
 * Reject as soon as the signal aborts, cleaning up the listener afterwards.
 * The original promise is always observed so a late rejection cannot surface
 * as an unhandled rejection.
 */
export function raceWithAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false
    function cleanup(): void {
      signal.removeEventListener('abort', onAbort)
    }
    function onAbort(): void {
      if (settled) return
      settled = true
      cleanup()
      reject(signal.reason ?? abortError())
    }
    promise.then(
      (value) => {
        if (settled) return
        settled = true
        cleanup()
        resolve(value)
      },
      (error: unknown) => {
        if (settled) return
        settled = true
        cleanup()
        reject(error)
      },
    )
    if (signal.aborted) {
      onAbort()
      return
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * Read a response body as UTF-8 text without letting a stalled stream outlive
 * the provider deadline. Cancels the stream when the signal aborts.
 */
export async function readResponseText(response: Response, signal: AbortSignal): Promise<string> {
  if (!response.body) return response.text()
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  try {
    for (;;) {
      if (signal.aborted) throw signal.reason ?? abortError()
      const { done, value } = await raceWithAbort(reader.read(), signal)
      if (signal.aborted) throw signal.reason ?? abortError()
      if (done) break
      text += decoder.decode(value, { stream: true })
    }
    text += decoder.decode()
    if (signal.aborted) throw signal.reason ?? abortError()
    return text
  } catch (error) {
    if (signal.aborted) void reader.cancel().catch(() => {})
    throw error
  }
}

/** Read an error-response detail without masking an abort as an empty string. */
export async function safeResponseText(response: Response, signal: AbortSignal): Promise<string> {
  try {
    return await readResponseText(response, signal)
  } catch (error) {
    if (isAbortError(error) || signal.aborted) throw error
    return ''
  }
}
