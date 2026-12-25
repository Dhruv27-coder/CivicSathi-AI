import { afterEach, describe, expect, it, vi } from 'vitest'
import { CloudflareProvider } from '../api/_lib/providers/cloudflare.ts'
import { GeminiProvider } from '../api/_lib/providers/gemini.ts'
import { createProvider } from '../api/_lib/providers/index.ts'
import { ProviderError, redact } from '../api/_lib/providers/types.ts'
import { createConfig } from './helpers.ts'

const INPUT = { system: 'sys', user: 'usr', maxOutputTokens: 512, timeoutMs: 5_000 }

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

async function expectProviderError(promise: Promise<unknown>, kind: string): Promise<ProviderError> {
  try {
    await promise
  } catch (error) {
    expect(error).toBeInstanceOf(ProviderError)
    expect((error as ProviderError).kind).toBe(kind)
    return error as ProviderError
  }
  throw new Error('Expected the provider call to fail')
}

describe('GeminiProvider', () => {
  it('sends the key in a header, not the URL, and parses candidate text', async () => {
    let seenUrl = ''
    let seenHeaders: Headers | null = null
    let seenBody: Record<string, unknown> = {}

    const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
      seenUrl = String(url)
      seenHeaders = new Headers(init?.headers)
      seenBody = JSON.parse(String(init?.body)) as Record<string, unknown>
      return jsonResponse({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] })
    }) as typeof fetch

    const provider = new GeminiProvider({ apiKey: 'test-key', fetchImpl })
    const output = await provider.generate(INPUT)

    expect(output.text).toBe('{"ok":true}')
    expect(output.model).toBe('gemini-3.5-flash-lite')
    expect(seenUrl).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
    )
    expect(seenUrl).not.toContain('test-key')
    expect(seenHeaders!.get('x-goog-api-key')).toBe('test-key')
    const generationConfig = seenBody.generationConfig as Record<string, unknown>
    expect(generationConfig.responseMimeType).toBe('application/json')
    expect(generationConfig.responseSchema).toBeTruthy()
    // Gemini 3.5 Flash Lite rejects thinkingBudget; it accepts thinkingLevel, and
    // minimal thinking keeps long Devanagari drafts from being truncated.
    expect(generationConfig.thinkingConfig).toEqual({ thinkingLevel: 'MINIMAL' })
  })

  it('maps MAX_TOKENS truncation to bad_response with a finish detail', async () => {
    const truncated = (async () =>
      jsonResponse({
        candidates: [{ content: { parts: [{ text: '{"analysis":' }] }, finishReason: 'MAX_TOKENS' }],
      })) as typeof fetch
    const error = await expectProviderError(
      new GeminiProvider({ apiKey: 'k', fetchImpl: truncated }).generate(INPUT),
      'bad_response',
    )
    expect(error.detail).toBe('finish:MAX_TOKENS')
  })

  it('maps HTTP 429 to rate_limited', async () => {
    const fetchImpl = (async () => new Response('quota', { status: 429 })) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    await expectProviderError(provider.generate(INPUT), 'rate_limited')
  })

  it('maps other HTTP errors to unavailable with a redacted detail', async () => {
    const fetchImpl = (async () =>
      new Response('bad key=SECRET123 and Bearer abc.def', { status: 403 })) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const error = await expectProviderError(provider.generate(INPUT), 'unavailable')
    expect(error.detail).not.toContain('SECRET123')
    expect(error.detail).not.toContain('abc.def')
  })

  it('maps an aborted request to timeout', async () => {
    const fetchImpl = (async () => {
      throw new DOMException('The operation was aborted.', 'AbortError')
    }) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    await expectProviderError(provider.generate(INPUT), 'timeout')
  })

  it('maps a safety block to content_rejected and an empty answer to bad_response', async () => {
    const blocked = (async () =>
      jsonResponse({ promptFeedback: { blockReason: 'SAFETY' } })) as typeof fetch
    await expectProviderError(new GeminiProvider({ apiKey: 'k', fetchImpl: blocked }).generate(INPUT), 'content_rejected')

    const empty = (async () => jsonResponse({ candidates: [] })) as typeof fetch
    await expectProviderError(new GeminiProvider({ apiKey: 'k', fetchImpl: empty }).generate(INPUT), 'bad_response')
  })
})

describe('GeminiProvider transient 503 retries', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  function unavailable(headers: Record<string, string> = {}): Response {
    return new Response(
      '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}',
      { status: 503, headers: { 'content-type': 'application/json', ...headers } },
    )
  }

  function success(): Response {
    return jsonResponse({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] })
  }

  it('retries a 503 after exponential backoff and returns the next success', async () => {
    vi.useFakeTimers()
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      return calls === 1 ? unavailable() : success()
    }) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const pending = provider.generate(INPUT)

    await vi.advanceTimersByTimeAsync(0)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(499)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    const output = await pending

    expect(calls).toBe(2)
    expect(output.text).toBe('{"ok":true}')
    expect(output.retries).toBe(1)
  })

  it('stops after two retries and preserves the 503 error mapping', async () => {
    vi.useFakeTimers()
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      return unavailable()
    }) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const pending = provider.generate(INPUT).catch((error: unknown) => error)

    await vi.advanceTimersByTimeAsync(0)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(500)
    expect(calls).toBe(2)
    await vi.advanceTimersByTimeAsync(1_000)
    const error = await pending

    expect(calls).toBe(3)
    expect(error).toBeInstanceOf(ProviderError)
    expect((error as ProviderError).kind).toBe('unavailable')
    expect((error as ProviderError).status).toBe(503)
    expect((error as ProviderError).detail).toContain('high demand')
    expect((error as ProviderError).retries).toBe(2)

    await vi.advanceTimersByTimeAsync(10_000)
    expect(calls).toBe(3)
  })

  it('waits for Retry-After seconds when it is longer than the backoff', async () => {
    vi.useFakeTimers()
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      return calls === 1 ? unavailable({ 'retry-after': '2' }) : success()
    }) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const pending = provider.generate(INPUT)

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(1_999)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    const output = await pending

    expect(calls).toBe(2)
    expect(output.text).toBe('{"ok":true}')
  })

  it('parses an HTTP-date Retry-After header', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-22T12:00:00.000Z'))
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      return calls === 1
        ? unavailable({ 'retry-after': 'Tue, 22 Dec 2026 12:00:02 GMT' })
        : success()
    }) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const pending = provider.generate(INPUT)

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(1_999)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    const output = await pending

    expect(calls).toBe(2)
    expect(output.text).toBe('{"ok":true}')
  })

  it('falls back to exponential backoff when Retry-After is invalid', async () => {
    vi.useFakeTimers()
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      return calls === 1 ? unavailable({ 'retry-after': 'not-a-date' }) : success()
    }) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const pending = provider.generate(INPUT)

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(499)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    const output = await pending

    expect(calls).toBe(2)
    expect(output.text).toBe('{"ok":true}')
  })

  it('respects a fractional Retry-After value by rounding up to milliseconds', async () => {
    vi.useFakeTimers()
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      return calls === 1 ? unavailable({ 'retry-after': '1.5' }) : success()
    }) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const pending = provider.generate(INPUT)

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(1_499)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    const output = await pending

    expect(calls).toBe(2)
    expect(output.text).toBe('{"ok":true}')
  })

  it('does not retry when Retry-After would exceed the timeout budget', async () => {
    vi.useFakeTimers()
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      return unavailable({ 'retry-after': '5' })
    }) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const error = await provider
      .generate({ ...INPUT, timeoutMs: 1_000 })
      .catch((caught: unknown) => caught)

    expect(calls).toBe(1)
    expect(error).toBeInstanceOf(ProviderError)
    expect((error as ProviderError).kind).toBe('unavailable')
    expect((error as ProviderError).status).toBe(503)
  })

  it('bounds total time including backoff across attempts', async () => {
    vi.useFakeTimers()
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      return unavailable()
    }) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const pending = provider
      .generate({ ...INPUT, timeoutMs: 1_200 })
      .catch((caught: unknown) => caught)

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(500)
    const error = await pending

    // The first 500 ms backoff fits; the second 1000 ms backoff would pass the deadline.
    expect(calls).toBe(2)
    expect(error).toBeInstanceOf(ProviderError)
    expect((error as ProviderError).kind).toBe('unavailable')
    expect((error as ProviderError).status).toBe(503)
  })

  it.each([
    [400, 'unavailable'],
    [401, 'unavailable'],
    [403, 'unavailable'],
    [404, 'unavailable'],
    [429, 'rate_limited'],
    [500, 'unavailable'],
  ] as const)('does not retry HTTP %i', async (status, kind) => {
    let calls = 0
    const fetchImpl = (async () => {
      calls += 1
      return new Response('upstream error', {
        status,
        headers: { 'retry-after': '1' },
      })
    }) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })

    await expectProviderError(provider.generate(INPUT), kind)
    expect(calls).toBe(1)
  })

  it('does not retry content rejection', async () => {
    let calls = 0
    const blocked = (async () => {
      calls += 1
      return jsonResponse({ promptFeedback: { blockReason: 'SAFETY' } })
    }) as typeof fetch
    await expectProviderError(
      new GeminiProvider({ apiKey: 'k', fetchImpl: blocked }).generate(INPUT),
      'content_rejected',
    )
    expect(calls).toBe(1)
  })

  it('does not retry unreadable responses', async () => {
    let calls = 0
    const unreadable = (async () => {
      calls += 1
      return new Response('not json', { status: 200 })
    }) as typeof fetch
    await expectProviderError(
      new GeminiProvider({ apiKey: 'k', fetchImpl: unreadable }).generate(INPUT),
      'bad_response',
    )
    expect(calls).toBe(1)
  })

  it('does not retry network errors or aborted requests', async () => {
    let networkCalls = 0
    const network = (async () => {
      networkCalls += 1
      throw new Error('socket reset')
    }) as typeof fetch
    await expectProviderError(
      new GeminiProvider({ apiKey: 'k', fetchImpl: network }).generate(INPUT),
      'unavailable',
    )
    expect(networkCalls).toBe(1)

    let abortCalls = 0
    const aborted = (async () => {
      abortCalls += 1
      throw new DOMException('The operation was aborted.', 'AbortError')
    }) as typeof fetch
    await expectProviderError(
      new GeminiProvider({ apiKey: 'k', fetchImpl: aborted }).generate(INPUT),
      'timeout',
    )
    expect(abortCalls).toBe(1)
  })
})

describe('CloudflareProvider', () => {
  it('posts to the account endpoint and reads result.response', async () => {
    let seenUrl = ''
    let seenHeaders: Headers | null = null
    const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
      seenUrl = String(url)
      seenHeaders = new Headers(init?.headers)
      return jsonResponse({ success: true, result: { response: '  {"ok":true}  ' } })
    }) as typeof fetch

    const provider = new CloudflareProvider({
      apiToken: 'cf-token',
      accountId: 'acc123',
      model: '@cf/meta/llama-3.1-8b-instruct',
      fetchImpl,
    })
    const output = await provider.generate(INPUT)

    expect(output.text).toBe('{"ok":true}')
    expect(output.retries).toBe(0)
    expect(seenUrl).toContain('/accounts/acc123/ai/run/')
    expect(seenHeaders!.get('authorization')).toBe('Bearer cf-token')
  })

  it('maps failures', async () => {
    const rateLimited = (async () => new Response('slow down', { status: 429 })) as typeof fetch
    await expectProviderError(
      new CloudflareProvider({ apiToken: 't', accountId: 'a', fetchImpl: rateLimited }).generate(INPUT),
      'rate_limited',
    )

    const empty = (async () => jsonResponse({ success: false, errors: [{ message: 'bad model' }] })) as typeof fetch
    const error = await expectProviderError(
      new CloudflareProvider({ apiToken: 't', accountId: 'a', fetchImpl: empty }).generate(INPUT),
      'bad_response',
    )
    expect(error.detail).toContain('bad model')
  })
})

describe('provider response-body deadlines (B3)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  function stalledResponse(
    status: number,
    initial: string,
    cancelBehaviour: () => Promise<void> = () => Promise.resolve(),
  ): { response: Response; cancelled: () => number } {
    let cancelCount = 0
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(initial))
      },
      cancel() {
        cancelCount += 1
        return cancelBehaviour()
      },
    })
    return {
      response: new Response(stream, {
        status,
        headers: { 'content-type': 'application/json' },
      }),
      cancelled: () => cancelCount,
    }
  }

  it('Gemini times out and cancels a stalled success body', async () => {
    vi.useFakeTimers()
    const stalled = stalledResponse(200, '{"candidates":[')
    const fetchImpl = (async () => stalled.response) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const pending = provider
      .generate({ ...INPUT, timeoutMs: 250 })
      .catch((error: unknown) => error)

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(250)
    const error = await pending

    expect(error).toBeInstanceOf(ProviderError)
    expect((error as ProviderError).kind).toBe('timeout')
    expect(stalled.cancelled()).toBe(1)
  })

  it('Gemini times out while reading a stalled non-OK error body', async () => {
    vi.useFakeTimers()
    const stalled = stalledResponse(500, 'upstream failed')
    const fetchImpl = (async () => stalled.response) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const pending = provider
      .generate({ ...INPUT, timeoutMs: 250 })
      .catch((error: unknown) => error)

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(250)
    const error = await pending

    expect(error).toBeInstanceOf(ProviderError)
    expect((error as ProviderError).kind).toBe('timeout')
    expect(stalled.cancelled()).toBe(1)
  })

  it('Gemini keeps the deadline active while discarding a 503 before retry', async () => {
    vi.useFakeTimers()
    let calls = 0
    const stalled = stalledResponse(503, 'busy', () => new Promise<void>(() => {}))
    const fetchImpl = (async () => {
      calls += 1
      return stalled.response
    }) as typeof fetch
    const provider = new GeminiProvider({ apiKey: 'k', fetchImpl })
    const pending = provider
      .generate({ ...INPUT, timeoutMs: 800 })
      .catch((error: unknown) => error)

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(799)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    const error = await pending

    expect(error).toBeInstanceOf(ProviderError)
    expect((error as ProviderError).kind).toBe('timeout')
    expect(calls).toBe(1)
  })

  it('Cloudflare times out and cancels a stalled success body', async () => {
    vi.useFakeTimers()
    const stalled = stalledResponse(200, '{"success":true,')
    const fetchImpl = (async () => stalled.response) as typeof fetch
    const provider = new CloudflareProvider({ apiToken: 't', accountId: 'a', fetchImpl })
    const pending = provider
      .generate({ ...INPUT, timeoutMs: 250 })
      .catch((error: unknown) => error)

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(250)
    const error = await pending

    expect(error).toBeInstanceOf(ProviderError)
    expect((error as ProviderError).kind).toBe('timeout')
    expect(stalled.cancelled()).toBe(1)
  })

  it('Cloudflare times out while reading a stalled error body', async () => {
    vi.useFakeTimers()
    const stalled = stalledResponse(500, 'upstream failed')
    const fetchImpl = (async () => stalled.response) as typeof fetch
    const provider = new CloudflareProvider({ apiToken: 't', accountId: 'a', fetchImpl })
    const pending = provider
      .generate({ ...INPUT, timeoutMs: 250 })
      .catch((error: unknown) => error)

    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(250)
    const error = await pending

    expect(error).toBeInstanceOf(ProviderError)
    expect((error as ProviderError).kind).toBe('timeout')
    expect(stalled.cancelled()).toBe(1)
  })
})

describe('createProvider', () => {
  it('returns null when disabled config is incomplete', () => {
    expect(createProvider(createConfig(), {})).toBeNull()
    expect(createProvider(createConfig({ model: null }), { AI_API_KEY: 'k' })).toBeNull()
    expect(
      createProvider(createConfig({ providerId: 'cloudflare' }), { AI_API_KEY: 'k' }),
    ).toBeNull()
    expect(
      createProvider(createConfig({ providerId: 'openrouter' as never }), { AI_API_KEY: 'k' }),
    ).toBeNull()
  })

  it('builds the configured provider from env', () => {
    const gemini = createProvider(createConfig(), { AI_API_KEY: 'k' })
    expect(gemini?.id).toBe('gemini')
    // Spike-script aliases work without AI_API_KEY so printed instructions are true.
    expect(createProvider(createConfig(), { GEMINI_API_KEY: 'k' })?.id).toBe('gemini')
    expect(createProvider(createConfig(), { GOOGLE_API_KEY: 'k' })?.id).toBe('gemini')
    expect(createProvider(createConfig(), { GEMINI_API_KEY: 'k', GOOGLE_API_KEY: 'g' })?.id).toBe('gemini')
    const cloudflare = createProvider(createConfig({ providerId: 'cloudflare' }), {
      AI_API_KEY: 'k',
      CLOUDFLARE_ACCOUNT_ID: 'acc',
    })
    expect(cloudflare?.id).toBe('cloudflare')
  })
})

describe('redact', () => {
  it('removes key-like material from log detail', () => {
    const cleaned = redact('GET /x?key=abc123&x=1 Authorization: Bearer eyJhbGciOi.xx')
    expect(cleaned).not.toContain('abc123')
    expect(cleaned).not.toContain('eyJhbGciOi')
  })
})
