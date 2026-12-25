/**
 * Small Web-standard HTTP helpers shared by every API entry.
 * Handlers speak `Request → Response`; only the Node adapter and the Vercel
 * entry know about Node's req/res objects.
 */

import type { ApiError, ApiErrorCode, ApiFailure, ApiSuccess } from '../../shared/types.ts'

export const NO_STORE = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store, no-cache, must-revalidate',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
} as const

export const MAX_BODY_BYTES = 8 * 1024

export type ReadJsonBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; reason: 'too_large' | 'invalid_json' | 'unsupported_media_type' }

export function newRequestId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `req_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
  }
}

export function jsonResponse<T, M>(status: number, payload: ApiSuccess<T, M> | ApiFailure): Response {
  return new Response(JSON.stringify(payload), { status, headers: NO_STORE })
}

export function okResponse<T, M>(data: T, meta: M, status = 200): Response {
  return jsonResponse<T, M>(status, { ok: true, data, meta })
}

export function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
  retryAfterSeconds?: number,
): Response {
  const error: ApiError = { code, message }
  if (typeof retryAfterSeconds === 'number') error.retryAfterSeconds = retryAfterSeconds
  const response = jsonResponse(status, { ok: false, error })
  if (typeof retryAfterSeconds === 'number') {
    response.headers.set('retry-after', String(retryAfterSeconds))
  }
  return response
}

function hasJsonContentType(header: string | null): boolean {
  if (!header) return false
  const [mediaType, ...parameters] = header.split(';')
  if (mediaType.trim().toLowerCase() !== 'application/json') return false

  for (const parameter of parameters) {
    const trimmed = parameter.trim()
    if (!trimmed) continue
    const equals = trimmed.indexOf('=')
    if (equals <= 0) return false
    const key = trimmed.slice(0, equals).trim().toLowerCase()
    let value = trimmed.slice(equals + 1).trim()
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1)
    }
    if (key !== 'charset' || value.toLowerCase() !== 'utf-8') return false
  }
  return true
}

function declaredTooLarge(header: string | null, maxBytes: number): boolean {
  if (!header) return false
  const value = header.trim()
  if (!/^\d+$/.test(value)) return false
  return Number(value) > maxBytes
}

type BodyReadResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'too_large' | 'invalid_json' }

async function readBodyText(request: Request, maxBytes: number): Promise<BodyReadResult> {
  if (!request.body) return { ok: true, text: '' }

  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let text = ''
  let totalBytes = 0
  let oversized = false

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value || value.byteLength === 0) continue
      totalBytes += value.byteLength
      if (totalBytes > maxBytes) {
        oversized = true
        try {
          await reader.cancel()
        } catch {
          // The stream is being abandoned because it is over the cap.
        }
        break
      }
      text += decoder.decode(value, { stream: true })
    }
    if (!oversized) text += decoder.decode()
  } catch {
    return { ok: false, reason: 'invalid_json' }
  } finally {
    reader.releaseLock()
  }

  return oversized ? { ok: false, reason: 'too_large' } : { ok: true, text }
}

/**
 * Read and parse a JSON request body under a hard byte ceiling. Unsupported
 * media types are refused before reading; bytes are counted raw while the
 * stream is read so chunked or multibyte bodies cannot bypass the ceiling.
 */
export async function readJsonBody(
  request: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<ReadJsonBodyResult> {
  if (!hasJsonContentType(request.headers.get('content-type'))) {
    return { ok: false, reason: 'unsupported_media_type' }
  }

  if (declaredTooLarge(request.headers.get('content-length'), maxBytes)) {
    try {
      await request.body?.cancel()
    } catch {
      // Rejecting before reading is already safe; a failed cancel is harmless.
    }
    return { ok: false, reason: 'too_large' }
  }

  const body = await readBodyText(request, maxBytes)
  if (!body.ok) return body

  try {
    return { ok: true, value: JSON.parse(body.text) as unknown }
  } catch {
    return { ok: false, reason: 'invalid_json' }
  }
}

/**
 * Same-origin guard for browser requests. A request with a foreign `Origin`
 * header is a cross-site call and is refused; requests without an `Origin`
 * header (curl, server-to-server, some privacy browsers) are allowed because
 * the endpoint is unauthenticated and the rate limiter still applies.
 */
export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true

  let originHost: string
  try {
    originHost = new URL(origin).host.toLowerCase()
  } catch {
    return false
  }

  // The Node adapter strips the `host` header, so fall back to the request URL
  // (which the adapter builds from `req.headers.host`).
  const forwardedHost = request.headers.get('x-forwarded-host')
  let requestHost = forwardedHost?.split(',')[0]?.trim().toLowerCase() ?? ''
  if (!requestHost) {
    try {
      requestHost = new URL(request.url).host.toLowerCase()
    } catch {
      return false
    }
  }
  return requestHost !== '' && originHost === requestHost
}

export class CallerKeyUnavailableError extends Error {
  constructor() {
    super('Caller hashing is unavailable because WebCrypto SHA-256 failed.')
    this.name = 'CallerKeyUnavailableError'
  }
}

/** Non-cryptographic mixing used only if WebCrypto is unavailable outside production. */
function fallbackCallerHash(value: string): string {
  let first = 0x811c9dc5
  let second = 0x9e3779b9
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    first = Math.imul(first ^ code, 0x01000193)
    second = Math.imul(second ^ (code + index), 0x85ebca6b)
  }
  return `${(first >>> 0).toString(16).padStart(8, '0')}${(second >>> 0)
    .toString(16)
    .padStart(8, '0')}`
}

/**
 * Caller identity for rate limiting: salted hash, never the raw address.
 *
 * In production, WebCrypto SHA-256 is required. If it is unavailable we fail
 * closed instead of silently downgrading to a non-cryptographic hash. Local
 * development keeps a stable per-caller fallback so rate limiting still works.
 */
export async function callerKey(
  request: Request,
  salt: string,
  options: { nodeEnv: string },
): Promise<string> {
  // Prefer platform-set headers; `x-forwarded-for` is the last resort because
  // local clients can set it themselves.
  const forwarded = request.headers.get('x-forwarded-for') ?? ''
  const ip =
    request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    request.headers.get('cf-connecting-ip')?.trim() ||
    forwarded.split(',')[0]?.trim() ||
    'unknown'

  const isProduction = options.nodeEnv.trim().toLowerCase() === 'production'
  const material = `${salt}:${ip}`
  try {
    const data = new TextEncoder().encode(material)
    const digest = await crypto.subtle.digest('SHA-256', data)
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
    return hex.slice(0, 32)
  } catch {
    if (isProduction) throw new CallerKeyUnavailableError()
    // WebCrypto is unavailable in local development: keep per-caller rate
    // limiting by mixing the salted identity into a stable bucket instead of
    // collapsing every caller into one shared fallback key.
    return fallbackCallerHash(material)
  }
}
