/** Vercel Function: GET /api/health */

import { handleHealth } from './_lib/health.ts'
import { createNodeHandler } from './_lib/node-adapter.ts'

export default createNodeHandler(handleHealth)
