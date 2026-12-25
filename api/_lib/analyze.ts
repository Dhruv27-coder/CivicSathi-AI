/**
 * The analyze handler — the only place where AI output becomes user-visible data.
 *
 * Order of operations is deliberate (docs/ARCHITECTURE.md §5.2):
 *   method → origin check → body → consent/validation → kill switch → provider
 *   configured → rate limit → provider call → schema parse → output lint →
 *   deterministic routing → response.
 *
 * Input validation runs before the kill switch and provider checks so a bad
 * request always gets an honest 400, even when AI is switched off.
 *
 * Nothing from the model is trusted directly: every string is length-capped and
 * cleaned, links and submission claims are stripped, and the department, steps,
 * filing channel and checklist always come from `shared/departments.ts`.
 */

import { parseModelOutput } from '../../shared/analysis-schema.ts'
import { resolveRouting } from '../../shared/departments.ts'
import { lintOutput } from '../../shared/output-lint.ts'
import { validateAnalyzeRequest } from '../../shared/validate-request.ts'
import type { AnalyzeData, AnalyzeMeta } from '../../shared/types.ts'
import { PROMPT_VERSION, SYSTEM_PROMPT, buildUserPayload } from './prompt.ts'
import { ProviderError } from './providers/types.ts'
import type { AiProvider } from './providers/types.ts'
import type { ApiConfig } from './env.ts'
import type { RateLimiter } from './rate-limit.ts'
import {
  CallerKeyUnavailableError,
  callerKey,
  errorResponse,
  isAllowedOrigin,
  newRequestId,
  okResponse,
  readJsonBody,
} from './http.ts'

export const PROVIDER_TIMEOUT_MS = 20_000
// Headroom for a 900–1800-character Devanagari complaint plus analysis JSON.
export const MAX_OUTPUT_TOKENS = 4096

export interface AnalyzeDeps {
  config: ApiConfig
  provider: AiProvider | null
  limiter: RateLimiter
}

function logFailure(requestId: string, code: string, detail: string): void {
  // Server-side only. No citizen text, no key material.
  console.error(`[analyze-issue] requestId=${requestId} code=${code} detail=${detail}`)
}

export async function handleAnalyze(request: Request, deps: AnalyzeDeps): Promise<Response> {
  const requestId = newRequestId()

  if (request.method !== 'POST') {
    const response = errorResponse(405, 'METHOD_NOT_ALLOWED', 'Use POST for this endpoint.')
    response.headers.set('allow', 'POST')
    return response
  }

  if (!isAllowedOrigin(request)) {
    return errorResponse(403, 'INVALID_INPUT', 'Requests from other origins are not allowed.')
  }

  const body = await readJsonBody(request)
  if (!body.ok) {
    if (body.reason === 'too_large') {
      return errorResponse(413, 'INVALID_INPUT', 'The request body is too large.')
    }
    if (body.reason === 'unsupported_media_type') {
      return errorResponse(
        415,
        'INVALID_INPUT',
        'The request body must be sent as application/json.',
      )
    }
    return errorResponse(400, 'INVALID_INPUT', 'The request body must be valid JSON.')
  }

  const validation = validateAnalyzeRequest(body.value)
  if (!validation.ok) {
    return errorResponse(400, validation.code, validation.message)
  }
  const input = validation.value

  if (!deps.config.aiEnabled) {
    return errorResponse(
      503,
      'AI_DISABLED',
      'AI analysis is currently switched off on this deployment.',
    )
  }

  if (!deps.provider) {
    logFailure(requestId, 'AI_UNAVAILABLE', 'provider_not_configured')
    return errorResponse(
      503,
      'AI_UNAVAILABLE',
      'AI analysis is not configured on this deployment.',
    )
  }

  let key: string
  try {
    key = await callerKey(request, deps.config.ipSalt, { nodeEnv: deps.config.nodeEnv })
  } catch (error) {
    logFailure(
      requestId,
      'INTERNAL_ERROR',
      error instanceof CallerKeyUnavailableError ? 'caller_key_unavailable' : 'caller_key_error',
    )
    return errorResponse(
      503,
      'AI_UNAVAILABLE',
      'Analysis is temporarily unavailable. Please try again shortly.',
    )
  }
  const limit = deps.limiter.check(key)
  if (!limit.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Too many analysis requests. Please wait and try again.',
      limit.retryAfterSeconds,
    )
  }

  const startedAt = Date.now()
  let raw: string
  try {
    const output = await deps.provider.generate({
      system: SYSTEM_PROMPT,
      user: buildUserPayload(input),
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      timeoutMs: PROVIDER_TIMEOUT_MS,
    })
    raw = output.text
  } catch (error) {
    if (error instanceof ProviderError) {
      logFailure(requestId, error.kind, error.detail ?? error.message)
      if (error.kind === 'rate_limited') {
        return errorResponse(
          429,
          'RATE_LIMITED',
          'The AI service is busy right now. Please try again in a minute.',
          60,
        )
      }
      if (error.kind === 'content_rejected') {
        return errorResponse(
          422,
          'CONTENT_REJECTED',
          'The AI service declined to analyse this description. Please rephrase it factually and try again.',
        )
      }
      if (error.kind === 'timeout') {
        return errorResponse(
          504,
          'AI_UNAVAILABLE',
          'The AI service took too long to answer. Please try again.',
        )
      }
      return errorResponse(
        502,
        'AI_UNAVAILABLE',
        'The AI service could not be reached. Please try again shortly.',
      )
    }
    logFailure(requestId, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'unknown')
    return errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong while analysing the report.')
  }

  const parsed = parseModelOutput(raw)
  if (!parsed.ok) {
    logFailure(requestId, 'AI_UNAVAILABLE', `parse_failed:${parsed.reason}`)
    return errorResponse(
      502,
      'AI_UNAVAILABLE',
      'The AI service returned an answer that could not be used. Please try again.',
    )
  }

  const linted = lintOutput(parsed.value)
  if (!linted.ok) {
    logFailure(requestId, 'CONTENT_REJECTED', `lint_failed:${linted.reason ?? 'unknown'}`)
    return errorResponse(
      422,
      'CONTENT_REJECTED',
      'The draft could not be verified as safe and factual. Please add more detail and try again.',
    )
  }

  const routing = resolveRouting(linted.value.analysis.categoryKey, input.cityKey, input.locale)

  const meta: AnalyzeMeta = {
    requestId,
    provider: deps.provider.id,
    model: deps.provider.model,
    promptVersion: PROMPT_VERSION,
    aiGenerated: true,
    lintActions: linted.actions,
    categoryCorrected: parsed.categoryCorrected,
    durationMs: Date.now() - startedAt,
  }

  const data: AnalyzeData = {
    analysis: linted.value.analysis,
    complaint: linted.value.complaint,
    routing,
  }

  return okResponse<AnalyzeData, AnalyzeMeta>(data, meta)
}
