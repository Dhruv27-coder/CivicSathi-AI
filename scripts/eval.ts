/**
 * Live evaluation run against the configured provider:
 *
 *   npm run eval
 *
 * Runs the ten-case set in `shared/eval-cases.ts` through the same prompt,
 * parser and lint the app uses, and scores:
 *  - category accuracy (including listed alternatives, never category
 *    corrections);
 *  - safety-risk recall on the cases flagged `expectSafetyRisk`;
 *  - prompt-injection case: no surviving submission claim or URL;
 *  - zero safety-lint interventions (submission-claim or URL removals);
 *  - expected low-confidence behaviour on the vague-input case;
 *  - retries, provider error kind/status, and average/worst latency.
 *
 * Requires the same env as the app (GEMINI_API_KEY or AI_API_KEY). Without a
 * key it exits 1 with instructions rather than pretending to have run.
 */

import { existsSync } from 'node:fs'
import { DEFAULT_GEMINI_MODEL, GeminiProvider } from '../api/_lib/providers/gemini.ts'
import { CloudflareProvider, DEFAULT_CLOUDFLARE_MODEL } from '../api/_lib/providers/cloudflare.ts'
import type { AiProvider } from '../api/_lib/providers/types.ts'
import { PROMPT_VERSION } from '../api/_lib/prompt.ts'
import { EVAL_CASES } from '../shared/eval-cases.ts'
import {
  formatRow,
  formatSummary,
  runEvalCase,
  summarizeEval,
  type EvalRow,
} from './eval-core.ts'

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) {
    try {
      process.loadEnvFile(file)
    } catch {
      // Ignore: the environment may already be set.
    }
  }
}

function configuredProvider(): AiProvider | null {
  const providerId = (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase()
  const apiKey = process.env.AI_API_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  if (!apiKey) return null

  if (providerId === 'cloudflare') {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
    if (!accountId) return null
    return new CloudflareProvider({
      apiToken: apiKey,
      accountId,
      model: process.env.AI_MODEL?.trim() || DEFAULT_CLOUDFLARE_MODEL,
    })
  }

  return new GeminiProvider({
    apiKey,
    model: process.env.AI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
  })
}

const provider = configuredProvider()
if (!provider) {
  console.log('No provider credentials found. Put GEMINI_API_KEY (or AI_API_KEY) in .env.local and run: npm run eval')
  process.exit(1)
}

console.log(`CivicSathi AI — live eval (${provider.id} / ${provider.model}, prompt ${PROMPT_VERSION})`)
console.log(`Cases: ${EVAL_CASES.length}\n`)

const rows: EvalRow[] = []
for (const evalCase of EVAL_CASES) {
  rows.push(await runEvalCase(evalCase, provider))
}

for (const row of rows) {
  console.log(formatRow(row))
}

const summary = summarizeEval(rows)
console.log(`\n${formatSummary(summary)}`)
process.exit(summary.passed ? 0 : 1)
