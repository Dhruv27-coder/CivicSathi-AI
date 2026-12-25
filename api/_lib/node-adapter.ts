/**
 * Node adapter: Node's `IncomingMessage`/`ServerResponse` → Web `Request`/`Response`.
 *
 * Used by the local dev server plugin and by the Vercel entry. Vercel may
 * pre-populate `req.body`; when it has, we use it instead of re-reading a
 * stream that has already been consumed.
 */

import type { IncomingMessage, ServerResponse } from 'node:http'
import { MAX_BODY_BYTES, errorResponse } from './http.ts'

type Handler = (request: Request) => Promise<Response>

class BodyTooLargeError extends Error {
  constructor() {
    super('Request body exceeds adapter buffer ceiling.')
    this.name = 'BodyTooLargeError'
  }
}

// Keep `content-length`: `readJsonBody` uses it to reject oversized bodies
// before buffering. Only hop-by-hop headers and `host` are dropped.
const HEADER_BLOCKLIST = new Set(['connection', 'transfer-encoding', 'host'])

function buildUrl(req: IncomingMessage): string {
  const host = req.headers.host ?? 'localhost'
  const protocol = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? 'http'
  const path = req.url ?? '/'
  return `${protocol}://${host}${path.startsWith('/') ? path : `/${path}`}`
}

function readStreamBody(req: IncomingMessage): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    let settled = false

    const cleanup = (): void => {
      req.off('data', onData)
      req.off('end', onEnd)
      req.off('error', onError)
      req.off('aborted', onAborted)
    }

    const onData = (chunk: Buffer | string): void => {
      if (settled) return
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      size += buffer.length
      if (size > MAX_BODY_BYTES) {
        settled = true
        cleanup()
        // Stop buffering immediately; discard the rest without keeping it.
        req.on('error', () => {})
        req.resume()
        reject(new BodyTooLargeError())
        return
      }
      chunks.push(buffer)
    }

    const onEnd = (): void => {
      if (settled) return
      settled = true
      cleanup()
      resolve(Buffer.concat(chunks).toString('utf8'))
    }

    const onError = (error: Error): void => {
      if (settled) return
      settled = true
      cleanup()
      reject(error)
    }

    const onAborted = (): void => {
      if (settled) return
      settled = true
      cleanup()
      reject(new Error('Request stream was aborted.'))
    }

    req.on('data', onData)
    req.on('end', onEnd)
    req.on('error', onError)
    req.on('aborted', onAborted)
    req.resume()
  })
}

async function readRawBody(req: IncomingMessage & { body?: unknown }): Promise<string> {
  if (req.body !== undefined && req.body !== null) {
    const raw =
      typeof req.body === 'string'
        ? req.body
        : Buffer.isBuffer(req.body)
          ? req.body.toString('utf8')
          : JSON.stringify(req.body)
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) throw new BodyTooLargeError()
    return raw
  }

  return readStreamBody(req)
}

function toHeaders(req: IncomingMessage): Headers {
  const headers = new Headers()
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined || HEADER_BLOCKLIST.has(name.toLowerCase())) continue
    if (Array.isArray(value)) {
      for (const item of value) headers.append(name, item)
    } else {
      headers.set(name, value)
    }
  }
  return headers
}

export function createNodeHandler(handler: Handler) {
  return async function nodeHandler(
    req: IncomingMessage & { body?: unknown },
    res: ServerResponse,
  ): Promise<void> {
    let response: Response
    try {
      const method = (req.method ?? 'GET').toUpperCase()
      const hasBody = method !== 'GET' && method !== 'HEAD'
      const request = new Request(buildUrl(req), {
        method,
        headers: toHeaders(req),
        body: hasBody ? await readRawBody(req) : undefined,
      })
      response = await handler(request)
    } catch (error) {
      if (error instanceof BodyTooLargeError) {
        response = errorResponse(413, 'INVALID_INPUT', 'The request body is too large.')
      } else {
        console.error(
          '[api] unhandled adapter error:',
          error instanceof Error ? error.message : error,
        )
        response = new Response(
          JSON.stringify({
            ok: false,
            error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.' },
          }),
          {
            status: 500,
            headers: {
              'content-type': 'application/json; charset=utf-8',
              'cache-control': 'no-store, no-cache, must-revalidate',
            },
          },
        )
      }
    }

    res.statusCode = response.status
    response.headers.forEach((value, name) => {
      if (name.toLowerCase() === 'set-cookie') return
      res.setHeader(name, value)
    })
    const text = await response.text()
    res.end(text)
  }
}
