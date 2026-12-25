import { describe, expect, it } from 'vitest'
import { MAX_BODY_BYTES, readJsonBody } from '../api/_lib/http.ts'

const URL = 'http://localhost/api/analyze-issue'

function streamRequest(
  chunks: Uint8Array[],
  headers: Record<string, string> = {},
): { request: Request; cancelled: () => number } {
  let cancelCount = 0
  let index = 0
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index >= chunks.length) {
        controller.close()
        return
      }
      controller.enqueue(chunks[index])
      index += 1
    },
    cancel() {
      cancelCount += 1
    },
  })
  const request = new Request(URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: stream,
    duplex: 'half',
  } as unknown as RequestInit)
  return { request, cancelled: () => cancelCount }
}

describe('readJsonBody content type', () => {
  it('accepts application/json with an optional utf-8 charset', async () => {
    for (const contentType of [
      'application/json',
      'application/json; charset=utf-8',
      'Application/JSON ; Charset="UTF-8"',
    ]) {
      const response = await readJsonBody(
        new Request(URL, {
          method: 'POST',
          headers: { 'content-type': contentType },
          body: '{"ok":true}',
        }),
      )
      expect(response, contentType).toEqual({ ok: true, value: { ok: true } })
    }
  })

  it('rejects missing and unsupported content types consistently', async () => {
    const missing = new Request(URL, {
      method: 'POST',
      body: new TextEncoder().encode('{}'),
    })
    expect(await readJsonBody(missing)).toEqual({
      ok: false,
      reason: 'unsupported_media_type',
    })

    for (const contentType of [
      'text/plain',
      'application/json; charset=latin1',
      'application/json; charset=utf-8; boundary=x',
      'application/jsonp',
    ]) {
      const response = await readJsonBody(
        new Request(URL, {
          method: 'POST',
          headers: { 'content-type': contentType },
          body: '{}',
        }),
      )
      expect(response, contentType).toEqual({
        ok: false,
        reason: 'unsupported_media_type',
      })
    }
  })
})

describe('readJsonBody streaming byte ceiling', () => {
  it('stops and cancels the stream once a chunked body exceeds the byte cap', async () => {
    const chunk = new Uint8Array(4_096).fill(0x61)
    const extra = new Uint8Array(4_097).fill(0x62)
    const { request, cancelled } = streamRequest([chunk, extra])

    expect(request.headers.get('content-length')).toBeNull()
    expect(await readJsonBody(request)).toEqual({ ok: false, reason: 'too_large' })
    expect(cancelled()).toBe(1)
  })

  it('counts UTF-8 bytes rather than UTF-16 code units', async () => {
    const encoder = new TextEncoder()
    const raw = encoder.encode(`{"description":"${'ह'.repeat(3_000)}"}`)
    expect(raw.byteLength).toBeGreaterThan(MAX_BODY_BYTES)

    const { request, cancelled } = streamRequest([raw])
    expect(await readJsonBody(request)).toEqual({ ok: false, reason: 'too_large' })
    expect(cancelled()).toBe(1)
  })

  it('decodes a multibyte character split across stream chunks', async () => {
    const value = { description: 'हिंदी और मराठी नाला शिकायत' }
    const bytes = new TextEncoder().encode(JSON.stringify(value))
    const marker = new TextEncoder().encode('ह')
    let markerIndex = -1
    for (let index = 0; index <= bytes.length - marker.length; index += 1) {
      if (marker.every((byte, offset) => bytes[index + offset] === byte)) {
        markerIndex = index
        break
      }
    }
    expect(markerIndex).toBeGreaterThan(0)
    const split = markerIndex + 1
    const { request } = streamRequest([bytes.slice(0, split), bytes.slice(split)])

    expect(await readJsonBody(request)).toEqual({ ok: true, value })
  })

  it('returns invalid_json for malformed JSON under the cap', async () => {
    const response = await readJsonBody(
      new Request(URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{not json',
      }),
    )
    expect(response).toEqual({ ok: false, reason: 'invalid_json' })
  })
})

describe('readJsonBody content-length handling', () => {
  it('rejects a declared content-length over the cap before reading', async () => {
    const { request } = streamRequest([new TextEncoder().encode('{}')], {
      'content-length': String(MAX_BODY_BYTES + 1),
    })
    expect(await readJsonBody(request)).toEqual({ ok: false, reason: 'too_large' })
  })

  it('ignores missing, invalid and non-numeric content-length headers', async () => {
    for (const contentLength of ['', 'not-a-number', '-5', '12abc', '1e9']) {
      const headers: Record<string, string> = {}
      if (contentLength !== '') headers['content-length'] = contentLength
      const response = await readJsonBody(
        new Request(URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: '{"ok":true}',
        }),
      )
      expect(response, contentLength || 'missing').toEqual({ ok: true, value: { ok: true } })
    }
  })

  it('still enforces the streaming cap when content-length understates or is invalid', async () => {
    for (const contentLength of ['10', 'bogus']) {
      const { request, cancelled } = streamRequest(
        [new Uint8Array(5_000).fill(0x61), new Uint8Array(4_000).fill(0x62)],
        { 'content-length': contentLength },
      )
      expect(await readJsonBody(request), contentLength).toEqual({
        ok: false,
        reason: 'too_large',
      })
      expect(cancelled(), contentLength).toBe(1)
    }
  })
})
