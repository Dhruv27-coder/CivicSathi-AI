/**
 * Vercel Function: POST /api/analyze-issue
 *
 * Thin entry only. All logic lives in `_lib/` so it can be tested without a
 * running server, and so the same handler serves the Vite dev server.
 */

import { handleAnalyze } from './_lib/analyze.ts'
import { createNodeHandler } from './_lib/node-adapter.ts'
import { getAnalyzeDeps } from './_lib/runtime.ts'

export default createNodeHandler((request) => handleAnalyze(request, getAnalyzeDeps()))
