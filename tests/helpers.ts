import type { AnalyzeDeps } from '../api/_lib/analyze.ts'
import type { ApiConfig } from '../api/_lib/env.ts'
import type { AiProvider, ProviderInput, ProviderOutput } from '../api/_lib/providers/types.ts'
import { RateLimiter } from '../api/_lib/rate-limit.ts'

export const VALID_REQUEST = {
  description:
    'The drain outside the school gate on College Road has been overflowing for four days and sewage is on the footpath.',
  locale: 'en',
  cityKey: 'nashik',
  consentAccepted: true,
} as const

export const VALID_MODEL_OUTPUT = {
  analysis: {
    categoryKey: 'drainage',
    issueSummary:
      'A drain on College Road has been overflowing for four days, putting sewage on the footpath used by schoolchildren.',
    severity: 'high',
    safetyRisk: 'Children walk through sewage on the footpath.',
    imageUsable: true,
    confidence: 'high',
    missingInformation: ['Exact building number', 'A photo of the drain'],
  },
  complaint: {
    title: 'Overflowing drain outside school gate on College Road',
    body: 'I am writing to report that the drain outside the school gate on College Road has been overflowing for the past four days. Sewage is flowing onto the footpath, and schoolchildren have to walk through it every morning and evening. The smell has become unbearable for the shops and homes nearby. [Ward number] and [landmark] can help locate the spot. I request an inspection and cleaning of the drain at the earliest.',
    requestedAction:
      'Please inspect and clear the blocked drain outside the school gate on College Road.',
  },
}

export function validModelJson(): string {
  return JSON.stringify(VALID_MODEL_OUTPUT)
}

export function createConfig(overrides: Partial<ApiConfig> = {}): ApiConfig {
  return {
    aiEnabled: true,
    providerId: 'gemini',
    model: 'gemini-3.5-flash-lite',
    dailyLimit: 50,
    ipSalt: 'test-salt',
    nodeEnv: 'test',
    ...overrides,
  }
}

export type FakeProvider = AiProvider & { calls: ProviderInput[] }

export function fakeProvider(
  responder: (input: ProviderInput) => Promise<ProviderOutput> | ProviderOutput,
  id = 'gemini',
  model = 'gemini-3.5-flash-lite',
): FakeProvider {
  const calls: ProviderInput[] = []
  return {
    id,
    model,
    calls,
    async generate(input: ProviderInput) {
      calls.push(input)
      return responder(input)
    },
  }
}

export function createDeps(overrides: Partial<AnalyzeDeps> = {}): AnalyzeDeps {
  return {
    config: createConfig(),
    provider: fakeProvider(() => ({ text: validModelJson(), model: 'gemini-3.5-flash-lite' })),
    limiter: new RateLimiter({ dailyLimit: 100 }),
    ...overrides,
  }
}

export function postRequest(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('http://localhost/api/analyze-issue', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}
