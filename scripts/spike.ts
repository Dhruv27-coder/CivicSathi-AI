/**
 * Provider spike — run this once with your own free-tier key:
 *
 *   npm run spike
 *
 * It reads `.env.local` (never committed), makes REAL calls to the configured
 * provider using the same prompt, schema, parser and lint as the app, and prints
 * what came back: latency, category, whether parsing and lint passed, and a
 * short excerpt. It never prints the key.
 *
 * Exit code 0 = at least Gemini answered and passed parse + lint.
 * Exit code 1 = no key, or the provider failed.
 */

import { existsSync } from 'node:fs'
import { CloudflareProvider, DEFAULT_CLOUDFLARE_MODEL } from '../api/_lib/providers/cloudflare.ts'
import { DEFAULT_GEMINI_MODEL, GeminiProvider } from '../api/_lib/providers/gemini.ts'
import type { AiProvider } from '../api/_lib/providers/types.ts'
import { parseModelOutput } from '../shared/analysis-schema.ts'
import { lintOutput } from '../shared/output-lint.ts'
import { PROMPT_VERSION, SYSTEM_PROMPT, buildUserPayload } from '../api/_lib/prompt.ts'

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) {
    try {
      process.loadEnvFile(file)
      console.log(`[env] loaded ${file}`)
    } catch {
      console.log(`[env] could not parse ${file}`)
    }
  }
}

const geminiKey = process.env.GEMINI_API_KEY || process.env.AI_API_KEY || process.env.GOOGLE_API_KEY
const geminiModel = process.env.AI_MODEL?.trim() || DEFAULT_GEMINI_MODEL
const cfToken = process.env.CLOUDFLARE_API_TOKEN
const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID
const cfModel = process.env.CLOUDFLARE_MODEL?.trim() || DEFAULT_CLOUDFLARE_MODEL

console.log(`\nCivicSathi AI — provider spike (prompt ${PROMPT_VERSION})`)
console.log(`Node ${process.version}`)
console.log(`GEMINI key present: ${geminiKey ? 'yes' : 'no'} | CLOUDFLARE credentials present: ${cfToken && cfAccount ? 'yes' : 'no'}\n`)

if (!geminiKey) {
  console.log('No Gemini key found.')
  console.log('1. Copy .env.example to .env.local')
  console.log('2. Create a free key at https://aistudio.google.com/apikey')
  console.log('3. In .env.local set: AI_PROVIDER=gemini, AI_MODEL=gemini-3.5-flash-lite, AI_API_KEY=your-key')
  console.log('4. Run: npm run spike   (GEMINI_API_KEY is also accepted)\n')
  process.exit(1)
}

const SAMPLES = [
  {
    label: 'English / Nashik',
    description:
      'The drain outside the school gate on College Road has been overflowing for four days. Sewage is on the footpath and children walk through it.',
    locale: 'en' as const,
    cityKey: 'nashik' as const,
  },
  {
    label: 'Hindi / Nashik',
    description:
      'हमारे मोहल्ले में नाली पिछले चार दिनों से बह रही है। स्कूल के गेट के सामने सड़क पर गंदा पानी फैल गया है और बच्चे उसी रास्ते से आते-जाते हैं।',
    locale: 'hi' as const,
    cityKey: 'nashik' as const,
  },
  {
    label: 'Marathi / Nashik',
    description:
      'कॉलेज रोडवर शाळेच्या गेटबाहेर गटार चार दिवसांपासून ओव्हरफ्लो होत आहे. पदपथावर सांडपाणी आहे आणि मुले त्याच रस्त्याने जातात.',
    locale: 'mr' as const,
    cityKey: 'nashik' as const,
  },
]

let geminiOk = 0

async function probe(provider: AiProvider, label: string, sample: (typeof SAMPLES)[number]): Promise<boolean> {
  const started = Date.now()
  try {
    const output = await provider.generate({
      system: SYSTEM_PROMPT,
      user: buildUserPayload(sample),
      maxOutputTokens: 2048,
      timeoutMs: 30_000,
    })
    const latency = Date.now() - started
    const parsed = parseModelOutput(output.text)
    if (!parsed.ok) {
      console.log(`  [${label}] ${latency} ms — PARSE FAILED (${parsed.reason})`)
      console.log(`  raw excerpt: ${output.text.slice(0, 300).replace(/\s+/g, ' ')}`)
      return false
    }
    const linted = lintOutput(parsed.value)
    console.log(
      `  [${label}] ${latency} ms — category=${parsed.value.analysis.categoryKey} severity=${parsed.value.analysis.severity} confidence=${parsed.value.analysis.confidence} categoryCorrected=${parsed.categoryCorrected}`,
    )
    console.log(
      `  lint=${linted.ok ? 'ok' : `FAILED (${linted.reason})`} actions=${JSON.stringify(linted.actions)} bodyChars=${parsed.value.complaint.body.length} safetyRisk=${parsed.value.analysis.safetyRisk ? 'yes' : 'no'}`,
    )
    console.log(`  title: ${linted.value.complaint.title}`)
    console.log(`  excerpt: ${linted.value.complaint.body.slice(0, 200).replace(/\s+/g, ' ')}…\n`)
    return linted.ok
  } catch (error) {
    const latency = Date.now() - started
    const message = error instanceof Error ? error.message : String(error)
    console.log(`  [${label}] ${latency} ms — ERROR: ${message}\n`)
    return false
  }
}

console.log(`--- Gemini (${geminiModel}) ---`)
const gemini = new GeminiProvider({ apiKey: geminiKey, model: geminiModel })
for (const sample of SAMPLES) {
  if (await probe(gemini, sample.label, sample)) geminiOk += 1
}
console.log(`Gemini passed ${geminiOk}/${SAMPLES.length} samples.\n`)

if (cfToken && cfAccount) {
  console.log(`--- Cloudflare Workers AI (${cfModel}) ---`)
  const cloudflare = new CloudflareProvider({ apiToken: cfToken, accountId: cfAccount, model: cfModel })
  await probe(cloudflare, SAMPLES[0].label, SAMPLES[0])
  console.log('')
} else {
  console.log('Cloudflare backup not tested (no CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID).\n')
}

process.exit(geminiOk > 0 ? 0 : 1)
