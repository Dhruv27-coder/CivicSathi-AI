/**
 * Dev-only Vite plugin that serves the real API handlers on `/api/*`.
 *
 * Why: the handlers are written once as `Request → Response` and reused by the
 * Vercel entry. Running them inside `npm run dev` means local verification needs
 * no Vercel CLI, no login and no second process — and the code path exercised in
 * development is the same code path deployed.
 *
 * Server-only variables are read from `.env.local` (or `.env`) and copied into
 * `process.env`. Only the names below are copied, and nothing is ever passed to
 * Vite's `define`, so no secret can be inlined into the browser bundle.
 */

import { loadEnv, type Plugin } from 'vite'
import { handleAnalyze } from '../api/_lib/analyze.ts'
import { handleHealth } from '../api/_lib/health.ts'
import { createNodeHandler } from '../api/_lib/node-adapter.ts'
import { getAnalyzeDeps, resetRuntime } from '../api/_lib/runtime.ts'

const SERVER_ENV_KEYS = [
  'AI_API_KEY',
  'GEMINI_API_KEY',
  'GOOGLE_API_KEY',
  'AI_PROVIDER',
  'AI_MODEL',
  'AI_ENABLED',
  'AI_DAILY_GLOBAL_LIMIT',
  'CLOUDFLARE_ACCOUNT_ID',
  'IP_HASH_SALT',
] as const

export function devApiPlugin(): Plugin {
  return {
    name: 'civicsathi-dev-api',
    apply: 'serve',
    configureServer(server) {
      const fileEnv = loadEnv(server.config.mode, server.config.envDir, '')
      let loaded = 0
      for (const key of SERVER_ENV_KEYS) {
        const value = fileEnv[key]
        if (value && !process.env[key]) {
          process.env[key] = value
          loaded += 1
        }
      }
      resetRuntime()

      if (loaded > 0) {
        server.config.logger.info(`[dev-api] loaded ${loaded} server variable(s) from .env files`)
      } else {
        server.config.logger.info(
          '[dev-api] no server variables found; /api/analyze-issue will answer AI_DISABLED',
        )
      }

      const analyze = createNodeHandler((request) => handleAnalyze(request, getAnalyzeDeps()))
      const health = createNodeHandler(handleHealth)

      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? '/').split('?')[0]
        if (pathname === '/api/analyze-issue') {
          void analyze(req, res)
          return
        }
        if (pathname === '/api/health') {
          void health(req, res)
          return
        }
        next()
      })
    },
  }
}
