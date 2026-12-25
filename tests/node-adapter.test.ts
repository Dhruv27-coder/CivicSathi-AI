import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it } from 'vitest'
import { MAX_BODY_BYTES } from '../api/_lib/http.ts'
import { createNodeHandler } from '../api/_lib/node-adapter.ts'

interface FakeResponse {
  statusCode: number
  headers: Record<string, string | number | string[]>
  text: string
  setHeader: (name: string, value: string | number | string[]) => void
  end: (body: string) => void
}

function createResponse(): FakeResponse {
  return {
    statusCode: 0,
    headers: {},
    text: '',
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value
    },
    end(body) {
      this.text = body
    },
  }
}

function createRequest(
  chunks: Buffer[],
  options: { headers?: Record<string, string>; body?: unknown } = {},
): IncomingMessage & { body?: unknown } {
  const stream = Readable.from(chunks) as unknown as IncomingMessage & { body?: unknown }
  stream.method = 'POST'
  stream.url = '/api/analyze-issue'
  stream.headers = {
    host: 'localhost',
    'content-type': 'application/json',
    ...options.headers,
  }
  if (options.body !== undefined) stream.body = options.body
  return stream
}

async function runAdapter(
  request: IncomingMessage & { body?: unknown },
  handler: (request: Request) => Promise<Response>,
): Promise<{ response: FakeResponse; text: string; json: unknown }> {
  const fake = createResponse()
  const nodeHandler = createNodeHandler(handler)
  await nodeHandler(request, fake as unknown as ServerResponse)
  let json: unknown = null
  try {
    json = JSON.parse(fake.text) as unknown
  } catch {
    json = null
  }
  return { response: fake, text: fake.text, json }
}

describe('node adapter request body ceiling (B10)', () => {
  it('accepts a streamed body at the cap and passes it to the handler', async () => {
    const body = Buffer.alloc(MAX_BODY_BYTES, 0x61)
    let handlerCalls = 0
    let received = ''
    const result = await runAdapter(
      createRequest([body.subarray(0, 4_000), body.subarray(4_000)]),
      async (request) => {
        handlerCalls += 1
        received = await request.text()
        return new Response('ok', { status: 200 })
      },
    )

    expect(handlerCalls).toBe(1)
    expect(received).toBe(body.toString('utf8'))
    expect(result.response.statusCode).toBe(200)
    expect(result.text).toBe('ok')
  })

  it('returns a consistent 413 before the handler sees an oversized streamed body', async () => {
    let handlerCalls = 0
    const result = await runAdapter(
      createRequest([
        Buffer.alloc(5_000, 0x61),
        Buffer.alloc(5_000, 0x62),
        Buffer.alloc(5_000, 0x63),
      ]),
      async () => {
        handlerCalls += 1
        return new Response('should not run')
      },
    )

    expect(handlerCalls).toBe(0)
    expect(result.response.statusCode).toBe(413)
    expect(result.json).toMatchObject({
      ok: false,
      error: { code: 'INVALID_INPUT' },
    })
    expect(result.response.headers['cache-control']).toContain('no-store')
  })

  it('also enforces the ceiling on a pre-populated req.body', async () => {
    let handlerCalls = 0
    const result = await runAdapter(
      createRequest([], { body: 'x'.repeat(MAX_BODY_BYTES + 1) }),
      async () => {
        handlerCalls += 1
        return new Response('should not run')
      },
    )

    expect(handlerCalls).toBe(0)
    expect(result.response.statusCode).toBe(413)
    expect(result.json).toMatchObject({ ok: false, error: { code: 'INVALID_INPUT' } })
  })
})
