import { describe, expect, it } from 'vitest'
import { resolveRouting } from '../shared/departments.ts'
import type { AnalyzeData, AnalyzeMeta } from '../shared/types.ts'
import {
  analyzeIssue,
  CLIENT_TIMEOUT_MS,
  isFallbackEligible,
} from '../src/lib/api.ts'

const data: AnalyzeData = {
  analysis: {
    categoryKey: 'drainage',
    issueSummary: 'A drain has been overflowing for four days.',
    severity: 'high',
    safetyRisk: 'Children walk through sewage.',
    imageUsable: true,
    confidence: 'high',
    missingInformation: ['The date you first noticed it'],
  },
  complaint: {
    title: 'Overflowing drain on College Road',
    body: 'The drain has been overflowing for four days.',
    requestedAction: 'Please clear the drain.',
  },
  routing: resolveRouting('drainage', 'nashik', 'en'),
}

const meta: AnalyzeMeta = {
  requestId: 'req-1',
  provider: 'gemini',
  model: 'gemini-3.5-flash-lite',
  promptVersion: 'analyze-issue@1',
  aiGenerated: true,
  lintActions: [],
  categoryCorrected: false,
  durationMs: 1200,
}

const input = {
  description: 'The drain outside the school gate has been overflowing for four days.',
  locale: 'en' as const,
  cityKey: 'nashik' as const,
}

function jsonFetch(payload: unknown, status = 200): typeof fetch {
  return (async () =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { 'content-type': 'application/json' },
    })) as unknown as typeof fetch
}

describe('analyzeIssue client', () => {
  it('sends exactly the four allowed request fields', async () => {
    let seenUrl = ''
    let seenInit: RequestInit | undefined
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      seenUrl = url
      seenInit = init
      return new Response(JSON.stringify({ ok: true, data, meta }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }) as unknown as typeof fetch

    const result = await analyzeIssue(
      { ...input, categoryKey: 'solid_waste' } as never,
      { fetchImpl },
    )

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.complaint.title).toBe(data.complaint.title)
      expect(result.meta.aiGenerated).toBe(true)
    }
    expect(seenUrl).toBe('/api/analyze-issue')
    expect(seenInit?.method).toBe('POST')
    expect(seenInit?.headers).toEqual({ 'content-type': 'application/json' })
    const body = JSON.parse(String(seenInit?.body)) as Record<string, unknown>
    expect(Object.keys(body).sort()).toEqual([
      'cityKey',
      'consentAccepted',
      'description',
      'locale',
    ])
    expect(body).toEqual({ ...input, consentAccepted: true })
  })

  it('maps API error envelopes and passes through retryAfterSeconds', async () => {
    const limited = await analyzeIssue(input, {
      fetchImpl: jsonFetch(
        { ok: false, error: { code: 'RATE_LIMITED', message: 'slow down', retryAfterSeconds: 137 } },
        429,
      ),
    })
    expect(limited).toEqual({ ok: false, code: 'RATE_LIMITED', retryAfterSeconds: 137 })

    const noNumber = await analyzeIssue(input, {
      fetchImpl: jsonFetch(
        { ok: false, error: { code: 'AI_UNAVAILABLE', message: 'down', retryAfterSeconds: '60' } },
        504,
      ),
    })
    expect(noNumber).toEqual({ ok: false, code: 'AI_UNAVAILABLE', retryAfterSeconds: undefined })

    const unknown = await analyzeIssue(input, {
      fetchImpl: jsonFetch({ ok: false, error: { code: 'SOMETHING_NEW' } }, 500),
    })
    expect(unknown).toEqual({ ok: false, code: 'UNKNOWN', retryAfterSeconds: undefined })
  })

  it('maps non-JSON responses and network failures safely', async () => {
    const nonJsonError = await analyzeIssue(input, {
      fetchImpl: (async () => new Response('bad gateway', { status: 502 })) as unknown as typeof fetch,
    })
    expect(nonJsonError).toEqual({ ok: false, code: 'NETWORK' })

    const nonJsonOk = await analyzeIssue(input, {
      fetchImpl: (async () => new Response('<html>ok</html>', { status: 200 })) as unknown as typeof fetch,
    })
    expect(nonJsonOk).toEqual({ ok: false, code: 'UNKNOWN' })

    const networkFail = await analyzeIssue(input, {
      fetchImpl: (async () => {
        throw new Error('offline')
      }) as unknown as typeof fetch,
    })
    expect(networkFail).toEqual({ ok: false, code: 'NETWORK' })
  })

  it('rejects success envelopes that fail shape or AI provenance checks', async () => {
    const badMeta = await analyzeIssue(input, {
      fetchImpl: jsonFetch({ ok: true, data, meta: { ...meta, aiGenerated: false } }),
    })
    expect(badMeta).toEqual({ ok: false, code: 'UNKNOWN' })

    const badData = await analyzeIssue(input, {
      fetchImpl: jsonFetch({
        ok: true,
        data: { ...data, analysis: { ...data.analysis, severity: 'extreme' } },
        meta,
      }),
    })
    expect(badData).toEqual({ ok: false, code: 'UNKNOWN' })
  })

  it('aborts after the client timeout and reports TIMEOUT', async () => {
    expect(CLIENT_TIMEOUT_MS).toBeGreaterThanOrEqual(30_000)

    const hangingFetch = (async (
      _url: unknown,
      init?: { signal?: AbortSignal | null },
    ) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))
      })) as unknown as typeof fetch

    const result = await analyzeIssue(input, { fetchImpl: hangingFetch, timeoutMs: 10 })
    expect(result).toEqual({ ok: false, code: 'TIMEOUT' })
  })

  it('offers fallback only for eligible failures', () => {
    for (const code of [
      'AI_DISABLED',
      'AI_UNAVAILABLE',
      'RATE_LIMITED',
      'CONTENT_REJECTED',
      'INTERNAL_ERROR',
      'NETWORK',
      'TIMEOUT',
      'UNKNOWN',
    ] as const) {
      expect(isFallbackEligible(code)).toBe(true)
    }
    for (const code of ['INVALID_INPUT', 'CONSENT_REQUIRED', 'METHOD_NOT_ALLOWED'] as const) {
      expect(isFallbackEligible(code)).toBe(false)
    }
  })
})
