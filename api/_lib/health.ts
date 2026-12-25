/**
 * Health endpoint. Reports whether AI is switched on and configured, without
 * ever exposing key material or model provider credentials.
 */

import { PROMPT_VERSION } from './prompt.ts'
import { getAnalyzeDeps } from './runtime.ts'
import { newRequestId, okResponse } from './http.ts'
import type { HealthData } from '../../shared/types.ts'

export async function handleHealth(request: Request): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(
      JSON.stringify({ ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET.' } }),
      { status: 405, headers: { 'content-type': 'application/json; charset=utf-8' } },
    )
  }

  const { config, provider } = getAnalyzeDeps()
  const data: HealthData = {
    service: 'civicsathi-api',
    aiEnabled: config.aiEnabled,
    aiConfigured: provider !== null,
    provider: provider?.id ?? null,
    model: provider?.model ?? null,
    promptVersion: PROMPT_VERSION,
    dailyLimit: config.dailyLimit,
  }

  return okResponse<HealthData, { requestId: string }>(data, { requestId: newRequestId() })
}
