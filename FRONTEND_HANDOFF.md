# CivicSathi AI — Phase 2 Frontend Handoff

> **CURRENT STATUS (updated 25 December 2026) — implementation brief is historical; the work below is IMPLEMENTED.**
> This document was prepared on 23 Dec 2026 as the Phase 2 frontend brief. The frontend pass described here has since been implemented locally and verified; it is retained as the instruction record, not as a list of missing work. Do not treat "add/implement/planned" instructions below as pending tasks.
>
> - **Implemented in `src/`:** AI-assisted drafting via the real `POST /api/analyze-issue` (no mock AI); deterministic plain-template manual fallback offered only on explicit action for fallback-eligible errors; editable title/body/requested action with truthful provenance ("AI-generated · edited by you"); browser Print / Save as PDF sheet (`PrintSheet.tsx`) via `window.print()`; local history save/open/open-and-print/delete/clear-all (`civicsathi:v1:history`, cap 20, text/metadata only, no images/base64); `/history` and `/privacy` pages; route titles/focus management; self-hosted Instrument Sans + Noto Sans Devanagari fonts; en/hi/mr UI and output; 30 s client timeout/fallback-eligible error handling. Routes: `/`, `/result`, `/history`, `/privacy`, `*`.
> - **Verified local baseline:** `npm run typecheck` PASS, `npm test` **PASS — 23 test files / 190 tests**, `npm run build` PASS, scoped Oxlint PASS. Live Gemini text verification on synthetic data: `npm run spike` 3/3 and 10-case `npm run eval` **PASS 10/10** (category accuracy 10/10, safety-risk recall 4/4, injection PASS, low-confidence PASS, zero safety-lint interventions, zero provider errors/retries) on `gemini-3.5-flash-lite`. See `docs/DECISIONS.md` P1-17 and P2-01.
> - **Still not done / not claimed:** photo upload/analysis (text-only app; no photo path), Supabase persistence/auth, `/api/explain-document` document explainer, Vercel deployment or any deployed URL, native-speaker review of Hindi/Marathi copy (`TRANSLATIONS_REVIEWED = false`), assistive-technology/manual screen-reader sign-off and a manual print-preview review in Chrome/Edge are still owner steps. Cloudflare backup remains untested (no credentials). Not an official government channel; never claims a complaint was submitted.
> - **Where this brief disagrees with current code or later status:** `README.md`, `DEVELOPMENT_PLAN.md` §14, `docs/ARCHITECTURE.md`, and `docs/DECISIONS.md` reflect the current verified state. Test counts and provider status below have been updated where stale, while the instruction body is otherwise preserved as written.

**Prepared:** 23 December 2026
**For:** Freebuff (one consolidated frontend implementation task)
**Repository:** `C:\Users\Dhruv\OneDrive\Desktop\CivicSathi AI`
**Base commit:** `6a5ed78` (local `main`, no remote). As of 25 Dec 2026 the Phase 1 + Phase 2 implementation still sits uncommitted in the working tree; nothing is staged or deployed.

## Ground Rules — Read Before Editing (historical brief — work already implemented)

- This is a **frontend-only** task. Do not change the backend, the API contract, shared domain contracts, config, dependencies, or documentation.
- The working tree already contains uncommitted Phase 1 work. **Never** reset, checkout, clean, stash, overwrite, or revert existing files. Preserve everything currently there.
- Do not add npm dependencies. The installed stack is fixed (React 19, Vite 8, TypeScript 7 strict, Tailwind 4, react-router 8, lucide-react, Oxlint, Vitest).
- **No mock AI, no hidden demo mode, no canned output presented as live AI.** The real `POST /api/analyze-issue` call stays wired exactly as it is.
- **Never claim a complaint was submitted, filed, registered, forwarded, or given a ticket number.** The manual template is plainly labelled as not AI and not submitted.
- **Text-only in this pass.** The backend does not accept images. Do not build a photo upload control yet; Section 10 explains why and what a future backend would need.
- If something in this handoff appears to require a forbidden file change, stop and report the conflict instead of editing the forbidden file.
- When code and older docs disagree, **this handoff and the actual source code win**. Some architecture docs still describe a planned `src/features/reporting/` folder and `src/i18n/en.ts`; the real code uses `src/features/report/` and `src/i18n/messages.ts`. Do not rename existing folders.

**Scope at a glance**

| In scope for this pass (frontend-only) | Explicitly out of scope |
| --- | --- |
| Editable complaint draft (title/body/requested action) with truthful provenance | Photo upload, image preview/compression, image analysis |
| Print sheet via browser print dialog ("Save as PDF"), Devanagari-safe print CSS | Any backend/shared change, including payload changes for photos |
| Deterministic manual fallback template using the citizen's own text + curated routing | Document explainer (`/api/explain-document` does not exist) |
| Local history in `localStorage` (save, open, re-export, delete, clear) | Supabase/auth/cloud persistence |
| Form/result/privacy UX and accessibility fixes, i18n for all new copy | Real government portal submission or scraping |
| Route titles, focus management, timeout/retry/rate-limit UX | New routes for photo/drafts beyond `/history` and existing routes |

---

## 1. Architecture and Folder Structure

### 1.1 Locked stack

| Layer | Installed / configured |
| --- | --- |
| UI runtime | React `19.3.1`, React DOM `19.3.1` |
| Build | Vite `8.4.5`, `@vitejs/plugin-react` `6.3.1` |
| Language | TypeScript `~7.1.2`, strict mode in all projects |
| Routing | `react-router` `8.5.5` (`BrowserRouter`, `Routes`, `Route`, `NavLink`, `Link`, `useNavigate`, `useLocation`) |
| Styling | Tailwind CSS `4.3.5` via `@tailwindcss/vite`; CSS-first, `src/index.css` is only `@import "tailwindcss";` |
| Icons | `lucide-react` `^1.94.0` (only icon source allowed) |
| Lint | Oxlint `^1.98.0` |
| Tests | Vitest `^5.1.2` (at brief time: 8 files / 91 tests; current verified: **23 files / 190 tests, all passing**) |
| No libraries for | i18n, state management, data fetching, PDF, component UI, forms, validation |

Scripts in `package.json`:

```bash
npm run dev        # Vite + dev-only /api/* plugin (real handlers, no Vercel CLI needed)
npm run typecheck  # tsc -b (checks app, node, and api projects)
npm run lint       # oxlint
npm test           # vitest run
npm run build      # tsc -b && vite build
```

There is no `tailwind.config.*` and no PostCSS config. Vitest has no separate config file; it runs the `tests/` directory.

### 1.2 Runtime architecture

```text
Browser (React SPA)
  src/features/report/ReportPage.tsx
      │  analyzeIssue() in src/lib/api.ts
      │  POST /api/analyze-issue  {description, locale, cityKey, consentAccepted: true}
      ▼
server/dev-api.ts (dev only, Vite plugin)  ── or ──  api/analyze-issue.ts (Vercel entry)
      ▼
api/_lib/analyze.ts  handleAnalyze()
      │ method → same-origin check → JSON body (8 KB cap) → validate/consent
      │ → AI_ENABLED kill switch → provider configured → rate limit
      │ → provider.generate() → parseModelOutput() → lintOutput()
      │ → resolveRouting(categoryKey, cityKey, locale) from shared/departments.ts
      ▼
JSON envelope { ok: true, data, meta } or { ok: false, error }

Browser validates the shape in src/lib/api.ts, saves session state, renders plain text.
No API key exists in the browser. The browser never calls Gemini or Cloudflare directly.
```

Key server-side facts that constrain frontend behaviour:

- Provider budget is **20 s** (`PROVIDER_TIMEOUT_MS`), including up to two bounded HTTP-503 retries. Vercel function `maxDuration` is 30 s.
- Body cap is **8 KB** (`MAX_BODY_BYTES`), so any future image payload would require a backend redesign.
- Rate limit is **3 requests/minute per salted-IP hash** plus a **global daily cap** (code default 30, max 500, local `.env.local` uses 20). Counters are in-memory per warm instance. 429 responses include `retryAfterSeconds`.
- Department, steps, checklist, filing channel, escalation and source links never come from the model. They always come from `shared/departments.ts` via `resolveRouting()`.
- `shared/departments.ts` is safe to import in the browser. It exports `CATEGORIES`, `CATEGORY_KEYS` (from `shared/types.ts`), `isCategoryKey()`, `getCategoryLabel()`, `resolveRouting()`, `DATA_LAST_VERIFIED`, `TRANSLATIONS_REVIEWED`.
- Frontend may import from `shared/` but **must not edit anything under `shared/`**.

### 1.3 Actual folder structure (current)

```text
api/
  analyze-issue.ts          # Vercel entry: wraps handleAnalyze
  health.ts                 # Vercel entry: wraps handleHealth
  _lib/
    analyze.ts              # handler pipeline, provider timeout 20 s
    env.ts                  # server env parsing; explicit AI_PROVIDER + AI_MODEL required
    health.ts               # GET/HEAD health response
    http.ts                 # envelopes, NO_STORE headers, 8 KB body reader, origin check, IP hash
    node-adapter.ts         # Node req/res ↔ Web Request/Response
    prompt.ts               # system prompt + user payload builder
    rate-limit.ts           # in-memory 3/min per caller + daily global cap
    runtime.ts              # builds deps (config, provider, limiter)
    providers/
      cloudflare.ts         # backup provider (built, not selected in app flow)
      gemini.ts             # primary provider: structured output, 503-only retry, redaction
      index.ts
      types.ts
server/
  dev-api.ts                # dev-only Vite plugin serving /api/*
shared/
  analysis-schema.ts        # model JSON parsing/normalisation + LIMITS
  data-meta.ts              # DATA_LAST_VERIFIED, TRANSLATIONS_REVIEWED
  departments.ts            # curated 7 categories × (nashik | generic) × en/hi/mr
  eval-cases.ts
  output-lint.ts            # strips URLs / submission claims / addressee blocks
  text.ts                   # control-character helpers
  types.ts                  # ALL shared API/domain types
  validate-request.ts       # MIN_DESCRIPTION=10, MAX_DESCRIPTION=2000, whitelist
scripts/
  eval.ts
  spike.ts
src/
  App.tsx                   # LocaleProvider + BrowserRouter + routes
  main.tsx
  index.css                 # @import "tailwindcss";
  components/
    Layout.tsx              # skip link, header/nav/language select, main, footer
    CopyButton.tsx          # clipboard + fallback + status live region
    ProvenanceTag.tsx       # 'ai' | 'verified' text tags
  features/
    report/
      ReportPage.tsx        # '/' form
      ResultPage.tsx        # '/result' result view
      PrivacyPage.tsx       # '/privacy'
      result-storage.ts     # sessionStorage hand-off (civicsathi.result, civicsathi.lastInput)
  i18n/
    locale-context.ts       # context + useLocale hook
    LocaleContext.tsx       # provider, localStorage civicsathi.locale, html lang
    messages.ts             # en/hi/mr dictionaries, MessageKey, LOCALE_LABELS
  lib/
    api.ts                  # browser client + response guards + ClientErrorCode
tests/                      # current: 23 Vitest files / 190 tests + helpers.ts (backend/shared/frontend)
index.html                  # static lang="en", viewport, theme-color #047857
vercel.json                 # SPA rewrite, CSP/security headers, maxDuration
vite.config.ts              # react(), tailwindcss(), devApiPlugin()
```

### 1.4 Planned frontend additions for this pass — now implemented (historical plan; current tree in `README.md`)

```text
src/
  components/
    ui.tsx                  # optional shared primitives: Button, Card, Alert, Field wrapper
  features/
    report/
      DraftEditor.tsx       # editable title/body/requestedAction fields
      PrintSheet.tsx        # print-only full complaint sheet
      manual-template.ts    # pure deterministic fallback builder (testable in Node)
      report-format.ts      # pure copy/print text/date helpers
    history/
      HistoryPage.tsx       # '/history'
      history-storage.ts    # versioned localStorage schema, cap 20, guards
  lib/
    format.ts               # optional pure localised date/wait formatting helpers
```

Keep files small and focused (roughly under 400 lines; hard max 800). Prefer pure functions for anything testable. There is no path-alias configured; use relative imports with explicit `.ts`/`.tsx` extensions, matching the existing code.

**State conventions:** React context only for locale; local component state for forms; `sessionStorage` for the current draft/result hand-off; `localStorage` for locale preference and saved history. No Redux/Zustand/TanStack Query.

---

## 2. Existing Routes and Intended Behaviour

`src/App.tsx` currently defines:

| Route | Component | Current behaviour (verified in code) | Phase 2 intended behaviour |
| --- | --- | --- | --- |
| `/` | `ReportPage` | Form with description (10–2000 chars, trimmed for validation), city select (`nashik` / `other`, default `other`), required consent checkbox, language select in header. Restores `description` and `cityKey` from `sessionStorage` key `civicsathi.lastInput` on mount. Submit is disabled until trimmed length is 10–2000 and not submitting. `handleSubmit` checks min length (inline hard-coded strings), checks consent → `CONSENT_REQUIRED`, calls `analyzeIssue({description: trimmed, locale, cityKey})`; client adds `consentAccepted: true`. On success saves `civicsathi.lastInput` + `civicsathi.result`, navigates `/result`. Errors show `t('errors.' + code)` in a `role="alert"` box. | Keep the same route and request. Add accessible live min-length guidance; persist typed draft while navigating/refresh (never persist consent); add local-only optional category selector for the manual template (not sent to API); add live loading status and 30 s client abort timeout; focus error; show real `retryAfterSeconds`; keep input on failure; offer a clearly labelled plain-template fallback on AI failures; fix start-over so the form is actually empty. |
| `/result` | `ResultPage` | Reads valid `location.state` first, else `loadResult()` from `civicsathi.result`; redirects to `/` with `replace` if neither is valid (renders `null` briefly). Shows amber "AI-assisted draft — not submitted" banner; optional red safety callout; AI analysis (severity chip, category chip, summary, missing info); read-only draft with `<details>` original description and `CopyButton` (copies `title + "\n\n" + body + "\n\n" + requestedAction`); verified routing card (generic fallback note, department, office hint, ordered steps, checklist, filing channel/portal link, escalation, sources, lastVerified); Edit / Start over; disclaimer. `handleStartOver` only calls `clearResult()`, leaving `lastInput` behind — a known bug. | Keep `/result`. Support two result kinds: AI and manual fallback. Make the draft editable with truthful provenance; copy/print/history use edited text. Add "Print / Save as PDF" opening browser print dialog and a print-only sheet. Save to local history only on explicit user action. Add "Try AI again" for manual results. Fix Start over to clear result **and** input. Add route title/focus handling and `lang` on generated content. |
| `/privacy` | `PrivacyPage` | Static localised privacy paragraphs (`privacy.p1`…`p5`) and back link. | Keep route. Add honest local-storage disclosure when local draft/history lands: what is stored locally, what stays in the tab, and how to clear it. |
| `/history` | `HistoryPage` (new) | Does not exist. | Add inside `Layout` and add a nav link. Lists saved local records (newest first), empty state, open, re-export (open result and print), per-item delete, clear-all with confirmation; all actions have unique accessible names; storage failures are surfaced. |
| `*` | `NotFound` | Localised message and link to `/`. | Keep. Add focus-visible ring to the link and route title. |

**Language:** `LocaleContext` wraps the router; the header's language `<select>` changes UI copy immediately and persists to `localStorage` key `civicsathi.locale`. `LocaleContext` sets `document.documentElement.lang` in an effect. Generated result content and routing are rendered in the locale captured in `input.locale` when the report was submitted. Changing the UI language on `/result` does **not** translate existing AI text or routing; see Section 6 for the required handling.

**Current session storage contract** (`src/features/report/result-storage.ts`):

- `civicsathi.result` — `{ data: AnalyzeData, meta: AnalyzeMeta, input: ReportInput }` where `ReportInput = { description, locale, cityKey }`. `isStoredResult` performs a partial structural guard; it does **not** validate arrays element types, `input.locale`, `input.cityKey`, `analysis.categoryKey`, `analysis.imageUsable`, etc.
- `civicsathi.lastInput` — `{ description, locale, cityKey }`; `loadInput()` only checks `description` is a string. `saveInput` is only called after a successful analysis and on "Edit".
- `clearResult()` removes only `civicsathi.result`.

Phase 2 may evolve these frontend-internal shapes, but must keep guards strict and version/migrate or ignore malformed data safely. Do not store consent. Do not store images or base64.

---

## 3. Exact `POST /api/analyze-issue` Request Schema

The backend contract is **closed** and must not change.

### 3.1 TypeScript shape (`shared/types.ts`)

```ts
export const LOCALES = ['en', 'hi', 'mr'] as const
export const CITY_KEYS = ['nashik', 'other'] as const

export interface AnalyzeRequest {
  description: string
  locale: 'en' | 'hi' | 'mr'
  cityKey: 'nashik' | 'other'
  consentAccepted: true
}
```

### 3.2 Exact JSON body

```json
{
  "description": "The drain outside the school gate on College Road has been overflowing for four days.",
  "locale": "en",
  "cityKey": "nashik",
  "consentAccepted": true
}
```

- **Exactly four keys allowed:** `description`, `locale`, `cityKey`, `consentAccepted`. Any extra key (for example `categoryKey`, `image`, `title`, `localeLabel`) returns `400 INVALID_INPUT` with `Unknown field: <key>.`
- `description`: must be a string; must not contain forbidden control characters. Tab (`\t`), newline (`\n`) and carriage return (`\r`) are allowed; every other C0 control char and DEL are rejected. CRLF is normalized to LF, then trimmed. After trim, JavaScript string length must be **10–2000** inclusive. Shorter or longer → `400 INVALID_INPUT`.
- `locale`: must be exactly one of `en`, `hi`, `mr`.
- `cityKey`: must be exactly one of `nashik`, `other`.
- `consentAccepted`: must be **exactly boolean `true`**. Missing, `false`, `"true"`, `1`, etc. → `400 CONSENT_REQUIRED`. Consent is checked **before** the unknown-field loop and all other validation; the UI must not pre-check it and must not persist it.
- Body must be a JSON object (not array/null/primitive) → otherwise `400 INVALID_INPUT`.
- Request header: `content-type: application/json`.
- Maximum body size: **8 KB** (`MAX_BODY_BYTES = 8 * 1024`). Declared `content-length` over the cap or actual raw text length over the cap → `413 INVALID_INPUT`.
- Same-origin guard: if an `Origin` header is present, its host must equal the request's `x-forwarded-host` (first value) or URL host; otherwise `403 INVALID_INPUT`. Requests without an `Origin` header are allowed.

### 3.3 What the frontend must do

- Call `POST /api/analyze-issue` through `analyzeIssue()` in `src/lib/api.ts` only; it already serialises `{ ...input, consentAccepted: true }`.
- Keep passing only `description` (trimmed), `locale`, `cityKey`. **Do not add `categoryKey` or any other field to this request.** The optional category selector for manual fallback stays local-only; the AI chooses its own category.
- Client-side validation is UX only; the server is authoritative.
- Do not cache or retry the POST automatically on non-idempotent paths beyond the user pressing a retry button. The provider layer already retries HTTP 503 internally; adding an uncontrolled frontend retry loop would multiply quota use.

---

## 4. Exact Successful Response Schema

Success: HTTP `200`, `content-type: application/json; charset=utf-8`, `cache-control: no-store, no-cache, must-revalidate`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer`.

```ts
export interface ApiSuccess<T, M> {
  ok: true
  data: T
  meta: M
}

export interface AnalyzeData {
  analysis: AnalysisResult
  complaint: ComplaintDraft
  routing: Routing
}

export interface AnalysisResult {
  categoryKey: 'drainage' | 'solid_waste' | 'water_supply' | 'roads'
    | 'street_lighting' | 'public_health' | 'other'
  issueSummary: string
  severity: 'low' | 'medium' | 'high'
  /** Non-null only when the model reports an immediate safety risk. */
  safetyRisk: string | null
  /** Always true for text-only requests; reserved for the future photo path. */
  imageUsable: boolean
  confidence: 'low' | 'medium' | 'high'
  missingInformation: string[]
}

export interface ComplaintDraft {
  title: string
  body: string
  requestedAction: string
}

export interface Routing {
  cityKey: 'nashik' | 'other'
  categoryKey: 'drainage' | 'solid_waste' | 'water_supply' | 'roads'
    | 'street_lighting' | 'public_health' | 'other'
  categoryLabel: string
  departmentName: string
  officeHint: string
  reportingSteps: string[]
  checklist: string[]
  filingChannel: {
    name: string
    url: string | null
    note: string
  }
  escalation: string
  sourceRefs: Array<{ label: string; url: string }>
  /** ISO date YYYY-MM-DD, e.g. "2026-12-22". */
  lastVerified: string
  isGenericFallback: boolean
}

export interface AnalyzeMeta {
  requestId: string
  provider: string
  model: string
  promptVersion: string
  aiGenerated: true
  lintActions: string[]
  categoryCorrected: boolean
  durationMs: number
}
```

Illustrative valid success envelope (values are examples; real department/routing strings always come from `shared/departments.ts`):

```json
{
  "ok": true,
  "data": {
    "analysis": {
      "categoryKey": "drainage",
      "issueSummary": "An overflowing drain outside a school gate has left sewage on the footpath for four days, putting children at risk.",
      "severity": "high",
      "safetyRisk": "Children walk through sewage on the footpath; this is a health hazard.",
      "imageUsable": true,
      "confidence": "high",
      "missingInformation": [
        "The exact address with a landmark",
        "The date you first noticed it"
      ]
    },
    "complaint": {
      "title": "Complaint regarding an overflowing drain outside a school gate",
      "body": "To the concerned authority,\n\nI wish to report that the drain outside the school gate on College Road has been overflowing for four days. Sewage is spread across the footpath and children walk through it every day.\n\nI request that the drain be inspected and cleared at the earliest.",
      "requestedAction": "Please inspect and clear the overflowing drain outside the school gate on College Road."
    },
    "routing": {
      "cityKey": "nashik",
      "categoryKey": "drainage",
      "categoryLabel": "Drainage and sewage",
      "departmentName": "Drainage Department, Nashik Municipal Corporation",
      "officeHint": "Handles blocked and overflowing drains, drainage connections and sewage overflow inside NMC limits.",
      "reportingSteps": [
        "Call the NMC grievance helpline on 7030300300 or register the complaint at grievance.nmcutilities.in.",
        "Give the exact location — street, ward or a landmark — and say how long the drain has been overflowing.",
        "Ask for a complaint or token number, keep it, and follow up with the ward office if nothing changes."
      ],
      "checklist": [
        "A photo of the overflowing drain or sewage",
        "The date you first noticed it",
        "The exact address with a landmark",
        "Any earlier complaint number or date",
        "Who is affected — homes, shops or a school"
      ],
      "filingChannel": {
        "name": "NMC grievance portal",
        "url": "http://grievance.nmcutilities.in",
        "note": "Register the complaint online and keep the token number the portal gives you."
      },
      "escalation": "If there is no response within 21 working days, escalate the same details on the Aaple Sarkar portal and quote the token number you were given.",
      "sourceRefs": [
        { "label": "Nashik Municipal Corporation — Departments", "url": "https://nmc.gov.in/home/getfrontpage/8/11/M" },
        { "label": "Nashik Municipal Corporation — complaint registration", "url": "http://grievance.nmcutilities.in" },
        { "label": "Aaple Sarkar Grievance Redressal Portal, Government of Maharashtra", "url": "https://grievances.maharashtra.gov.in/en" }
      ],
      "lastVerified": "2026-12-22",
      "isGenericFallback": false
    }
  },
  "meta": {
    "requestId": "0b0f0a4c-2e5f-4a9b-8a10-3f3d4e5a6b7c",
    "provider": "gemini",
    "model": "gemini-3.5-flash-lite",
    "promptVersion": "analyze-issue@1",
    "aiGenerated": true,
    "lintActions": [],
    "categoryCorrected": false,
    "durationMs": 6983
  }
}
```

Important notes for rendering:

- `routing` is deterministic and localized at request time via `resolveRouting(categoryKey, cityKey, input.locale)`. It is not re-translated when the UI language changes.
- When `isGenericFallback` is true, city-specific data was unavailable (or `cityKey === 'other'`); keep showing the honest generic-guidance note.
- `filingChannel.url` may be `null`; only render the portal link when it is a non-empty string. `sourceRefs` URLs come from the curated table; never render URLs from model text (backend strips them).
- `analysis.confidence` is intentionally **not displayed** as a trust score (decision P1-05). Keep that decision unless the owner changes it.
- `analysis.imageUsable` is always `true` for text-only requests today. Do not display it or build UI around it yet.
- `meta.aiGenerated` is always `true` on success. `analyzeIssue()` rejects success envelopes that fail structural guards or have `meta.aiGenerated !== true` and returns `UNKNOWN`.
- `meta.lintActions` may include values like `url_removed`, `submission_claim_removed:<field>`, `addressee_removed`. It is metadata for debugging; do not display raw action names unless you add localized, truthful UI. Do not expose `meta` wholesale.
- The browser render must remain plain text (React escaping); no `dangerouslySetInnerHTML`.

---

## 5. Error Response Schema and Handling

### 5.1 Envelope

```ts
export interface ApiFailure {
  ok: false
  error: {
    code: ApiErrorCode
    message: string          // locale-neutral English; UI maps code → localized copy
    retryAfterSeconds?: number
  }
}

export const API_ERROR_CODES = [
  'INVALID_INPUT', 'CONSENT_REQUIRED', 'IMAGE_TOO_LARGE', 'UNSUPPORTED_IMAGE',
  'RATE_LIMITED', 'AI_DISABLED', 'AI_UNAVAILABLE', 'CONTENT_REJECTED',
  'METHOD_NOT_ALLOWED', 'INTERNAL_ERROR',
] as const
```

`error.message` is **not** shown directly to the user; the UI uses `t('errors.' + code)`. `retryAfterSeconds` is added only for `RATE_LIMITED`; the server also sets a `retry-after` header with the same value.

### 5.2 Exact status and code mapping (from `api/_lib/analyze.ts`, `http.ts`, `rate-limit.ts`)

| HTTP | `error.code` | Trigger | `retryAfterSeconds` | Frontend handling |
| --- | --- | --- | --- | --- |
| 200 | — | Success | — | Render result as in Section 4. |
| 405 | `METHOD_NOT_ALLOWED` | Non-POST method (`allow: POST` header) | — | Should not happen from the app; show mapped error. |
| 403 | `INVALID_INPUT` | `Origin` header present and host mismatch | — | Show `errors.INVALID_INPUT`; do not retry in a loop. |
| 413 | `INVALID_INPUT` | Declared or actual body > 8 KB | — | Show `errors.INVALID_INPUT`. UI already caps description at 2000 chars. |
| 400 | `INVALID_INPUT` | Invalid JSON; body not an object; unknown field; bad description/control chars/length; bad locale/city | — | Show error; keep input; link/focus where applicable. |
| 400 | `CONSENT_REQUIRED` | `consentAccepted !== true` | — | Show `errors.CONSENT_REQUIRED`; associate with consent checkbox (`aria-invalid`, `aria-describedby`). UI should normally catch this before calling. |
| 503 | `AI_DISABLED` | Operator kill switch (`AI_ENABLED !== 'true'`) | — | Show localized message; offer plain template fallback (user clicks; never auto-fake AI). |
| 503 | `AI_UNAVAILABLE` | AI provider not configured | — | Same as above; message must not promise a template the UI does not show. |
| 429 | `RATE_LIMITED` | Per-IP 3/min limit (`retryAfterSeconds` = seconds until oldest hit leaves the 60 s window) or daily global cap (`retryAfterSeconds` = seconds until next UTC midnight) | yes | Show localized message with real wait; disable submit until wait elapses or show countdown; offer plain template fallback. |
| 429 | `RATE_LIMITED` | Provider returned rate limit | always `60` | Same; wait 60 s. |
| 422 | `CONTENT_REJECTED` | Provider safety/content block, or output lint failed (e.g. required field emptied or body below minimum) | — | Show localized message telling user to add detail/rephrase; offer plain template fallback with their own text; keep input. |
| 422 | `CONTENT_REJECTED` | Provider content rejected | — | Same. |
| 504 | `AI_UNAVAILABLE` | Provider timeout (shared 20 s budget exhausted) | — | Show unavailable message; offer retry button and plain template fallback. |
| 502 | `AI_UNAVAILABLE` | Provider fetch/HTTP error after bounded retries; unparsable model output | — | Show unavailable message; offer retry and plain template fallback. |
| 500 | `INTERNAL_ERROR` | Unexpected server exception | — | Show mapped error; keep input; offer retry and plain template fallback. |

Notes:

- Only upstream HTTP 503 is retried inside the Gemini provider (max 2 retries, 500 ms then 1000 ms backoff, within the single 20 s provider deadline). Frontend must not add provider-level retries.
- `IMAGE_TOO_LARGE` and `UNSUPPORTED_IMAGE` exist in `API_ERROR_CODES` and translations, but **the current analyze handler never emits them** because there is no image field. Do not build UI paths that pretend they can happen. Their current translations say photo upload is not supported yet; that is accurate for now.
- `shared/output-lint.ts` has a stale header comment mentioning a manual-template fallback; the actual handler returns `422 CONTENT_REJECTED` when lint fails. The client-side manual template in this pass handles that UX.

### 5.3 Client handling contract (`src/lib/api.ts`)

```ts
export type ClientErrorCode = ApiErrorCode | 'NETWORK' | 'UNKNOWN'   // add 'TIMEOUT' if you use a client abort

export type ClientResult =
  | { ok: true; data: AnalyzeData; meta: AnalyzeMeta }
  | { ok: false; code: ClientErrorCode; retryAfterSeconds?: number }
```

Current behaviour to preserve and improve:

- Fetch/network failure → `{ ok: false, code: 'NETWORK' }`.
- Response not valid JSON → `NETWORK` if `!response.ok`, else `UNKNOWN`.
- Success envelope with bad shape or `meta.aiGenerated !== true` → `UNKNOWN`.
- Error envelope with unknown/missing code → `UNKNOWN`; `retryAfterSeconds` is only passed through if it is a `number`.
- All codes currently have entries in `messages.ts` (`errors.*`), plus `errors.NETWORK` and `errors.UNKNOWN`.
- Add a client-side `AbortController` timeout (suggest ~30 s, slightly above the server's 20 s provider budget + overhead). Map abort/timeout to a client-only code (e.g. `'TIMEOUT'`) with a new localized `errors.TIMEOUT`; keep `ClientErrorCode` in `src/lib/api.ts` (not in `shared/types.ts`). Always reset loading state on every path.
- Show a persistent polite loading status while waiting ("Analysing… this can take up to 20 seconds" localized), not just a button label change.
- **Fallback-eligible error codes** (offer an explicit button "Use a plain template instead" — never auto-switch silently): `AI_DISABLED`, `AI_UNAVAILABLE`, `RATE_LIMITED`, `CONTENT_REJECTED`, `INTERNAL_ERROR`, `NETWORK`, `TIMEOUT`, `UNKNOWN`. Do **not** offer fallback for `INVALID_INPUT`, `CONSENT_REQUIRED`, or `METHOD_NOT_ALLOWED`; those need the user to fix the form or are impossible from the UI. For `RATE_LIMITED`, show the wait/countdown and still allow choosing the manual template.
- Error state must keep the user's description, city, category and consent attempt; do not wipe the form.

---

## 6. i18n Implementation and Extension

### 6.1 Current implementation (exact)

- `src/i18n/messages.ts`:
  - `const en = { ... } as const` is the canonical key set.
  - `export type MessageKey = keyof typeof en`
  - `const hi: Record<MessageKey, string> = { ... }`, `const mr: Record<MessageKey, string> = { ... }` — a missing key in Hindi/Marathi is a TypeScript error.
  - `export const MESSAGES: Record<Locale, Record<MessageKey, string>> = { en, hi, mr }`
  - `export const LOCALE_LABELS: Record<Locale, string> = { en: 'English', hi: 'हिंदी', mr: 'मराठी' }`
- `src/i18n/LocaleContext.tsx`:
  - `LocaleProvider` holds `locale` in state; initial value read from `localStorage` key `civicsathi.locale` (validated against `LOCALES`), fallback `'en'`.
  - `setLocale` updates state and tries to write `localStorage` (errors swallowed).
  - `useEffect` sets `document.documentElement.lang = locale`.
  - `useMemo` provides `{ locale, setLocale, t: (key: MessageKey) => MESSAGES[locale][key] }`.
- `src/i18n/locale-context.ts`: `LocaleContext` and `useLocale()`; throws if used outside `LocaleProvider`.
- `index.html` starts `<html lang="en">`; `src/main.tsx` renders `<App />` in `StrictMode`.
- `t(key)` takes **only a key** — there is no interpolation, pluralisation, or number/date formatting helper yet.
- `messages.ts` header and `shared/data-meta.ts` both note Hindi/Marathi are **not reviewed by a native speaker**; `TRANSLATIONS_REVIEWED = false` is shown in the footer via `footer.translationNote`. Do not flip this flag to true.
- Existing image error translations (`errors.IMAGE_TOO_LARGE`, `errors.UNSUPPORTED_IMAGE`) include "Photo upload is not supported yet." Keep that honest.
- `home.intro` says "No account, no photo, no cost." Keep "no photo" true in this text-only pass.
- Some existing UI strings are hard-coded English: skip link `Skip to content`, `nav aria-label="Primary"` in `Layout.tsx`, and the min-length hint in `ReportPage.tsx` (inline locale ternaries). Localise these.
- `result.summary` exists but is currently unused; either use it or leave it.

### 6.2 Rules for adding copy

1. Add every new key to `en`, then to `hi` and `mr` with the same key. Never add a key to only one locale. `npm run typecheck` must pass.
2. Group keys by feature using the existing dotted style (`form.*`, `result.*`, `errors.*`, `privacy.*`, `history.*`, `manual.*`, `print.*`, `a11y.*`, etc.).
3. Keep `t(key)` simple. If you need values (e.g. countdown, character minimum, category name), write a tiny pure helper such as `formatMessage(template, params)` using `{name}` placeholders, or build the sentence from localized fragments. Do not introduce an i18n library.
4. Dates: use `Intl.DateTimeFormat(locale, { dateStyle: 'long' })` (and `Intl.NumberFormat` where useful) — no hard-coded month names. `lastVerified` is an ISO date; keep the machine-readable `<time dateTime="YYYY-MM-DD">` attribute while showing a localized display.
5. Devanagari typography: do **not** apply `uppercase` or `tracking-*` to localized text. Current uppercase/tracking labels on `ResultPage` (`text-xs font-semibold uppercase tracking-wide`) contradict the architecture rule; apply uppercase/tracking only for `locale === 'en'` or remove it. Never letter-space Hindi/Marathi.
6. `lang` attributes: set `lang={locale}` on language `<option>`s (at least `hi`/`mr` labels), and set `lang={result.input.locale}` on generated/manual content regions (draft fields, complaint text, routing block) so screen readers and print shape Devanagari correctly even if the UI locale is switched. Also localize `aria-label` for the primary nav and the skip link.
7. If you need interpolation for Hindi/Marathi grammar, keep placeholders explicit and verify the rendered sentence reads naturally; do not concatenate English word order blindly.
8. `document.title` should be localized per route (e.g. base app name + route-specific label). Update on locale/route change.
9. New fallback/manual/print/history strings must be written in all three languages with formal register suitable for a civic complaint. Since native review has not happened, keep `TRANSLATIONS_REVIEWED = false` and the footer disclosure.
10. On `/result`, if the UI locale differs from `result.input.locale`, the page labels change but the generated content remains in the generation language. Add a visible, localized explanatory note (and keep `lang` correct); do not pretend the draft re-translates. A "Create a new report in this language" hint or link is fine.

### 6.3 New copy that will be needed (minimum)

At least: skip link, primary-nav label, min-length guidance, consent error link, loading/wait message, client-timeout message, dynamic rate-limit wait, "Try again", "Use a plain template instead", manual banner/tag/explanation/title/body/action, "Save to history", "Saved", "Saved to history" confirmation, history page title/empty state/actions/confirmations/storage error, "Print / Save as PDF" button, print helper text, print sheet labels (date, prepared with, not submitted, AI/manual disclosure), editable-draft labels/hints/counters/errors, "AI-generated · edited by you" tag, language-mismatch note, and privacy paragraph for local storage. Keep existing `errors.*` keys intact unless the meaning changes (and then update all three locales).

---

## 7. Reusable Components

### 7.1 Existing components (preserve and extend)

- `src/components/Layout.tsx`
  - Skip link → `#main`; header with brand link, primary `<nav>`, language `<select>`; `<main id="main">` with `max-w-3xl`; footer with disclaimer, data verification date and (when `!TRANSLATIONS_REVIEWED`) translation disclosure.
  - Phase 2: localize skip link and nav label; add History nav link; add `focus-visible` classes to nav links; make active nav state have a non-colour cue (underline/border plus existing `aria-current` from `NavLink`); add `tabIndex={-1}` to `<main>`; handle route-change focus to `main`/heading and scroll-to-top; set localized `document.title` (can be done in pages or Layout); add `lang` on Devanagari option labels; improve touch targets (nav/select ≥ 24 px, prefer 44 px); keep responsive wrapping.
- `src/components/CopyButton.tsx`
  - Copies passed text via `navigator.clipboard.writeText` with `execCommand('copy')` fallback; state resets after 4 s; button label changes and a `role="status" aria-live="polite"` span repeats the same message.
  - Phase 2: keep the clipboard/fallback behaviour. Fix double announcement (announce success/failure exactly once — recommended: keep the button's accessible name stable and put the changing status only in the live region, or change the icon only). Keep focus on the button. It should accept the **current edited draft text** from its parent (not a stale value). No `role="status"` duplication with other status regions.
- `src/components/ProvenanceTag.tsx`
  - Current variants: `'ai'` (amber pill, `Sparkles` icon, `t('result.aiTag')`), `'verified'` (emerald pill, `BadgeCheck` icon, `t('result.verifiedTag')`). Text + icon, never colour alone.
  - Phase 2: extend to `'ai' | 'ai-edited' | 'verified' | 'manual'`:
    - `ai` — amber, "AI-generated" (existing `result.aiTag`).
    - `ai-edited` — amber/neutral, localized "AI-generated · edited by you"; shown on draft cards once the citizen changes any field.
    - `verified` — emerald, "Verified lookup — not AI" (existing; used on routing cards for both AI and manual results).
    - `manual` — neutral slate, localized "Plain template — no AI" (visible text, not colour-only). Never use amber/emerald for manual. Add localized keys.
  - Do not add a variant that implies official filing/submission.

### 7.2 Recommended new shared primitives (`src/components/ui.tsx`)

Do not install a UI library. Extract only what removes real duplication:

- `Button` — variants `primary` (emerald) and `secondary` (white bordered), optional `loading`, `fullWidthOnMobile`, icon slot, proper `type`. Preserve `focus-visible:outline-2 focus-visible:outline-offset-2` and disabled styles (`bg-slate-300 text-slate-600`, readable contrast). Minimum target height 44 px for primary actions (e.g. `py-2.5`/`py-3`), ≥ 24 px for any small control.
- `Card` — white `rounded-xl border border-slate-200 p-5 shadow-sm`, optional accent stripe (`amber` for AI, `emerald` for verified, none/neutral for manual).
- `Alert` — variants `error` (red, `role="alert"`, `AlertCircle` icon) and `info` (sky, e.g. `role="status"` or plain note). Title + message; focusable container option for error focus.
- `Field` — label, hint, error, counter, `aria-describedby`/`aria-invalid` wiring using `useId`. Keeps form accessibility consistent across ReportPage and DraftEditor.
- Existing `CopyButton` and `ProvenanceTag` remain separate files; do not duplicate their logic.

All icons from `lucide-react`, always `aria-hidden="true"` when adjacent text exists. Icon-only buttons (e.g. history delete) need a localized `aria-label` with the item title and a ≥ 44 px hit area. Components stay presentational; data fetching, validation and storage live in feature/lib modules.

---

## 8. Styling and Tailwind Conventions

### 8.1 Setup

- Tailwind CSS **v4.3.5** via `@tailwindcss/vite` in `vite.config.ts`.
- `src/index.css` is currently exactly `@import "tailwindcss";`. No theme config, no custom component classes, no `@font-face`, no print CSS, no reduced-motion CSS.
- Utilities are written inline in TSX. Do not add a `tailwind.config.js` or PostCSS config.
- `index.html` sets `theme-color` `#047857` (= `emerald-700`).

### 8.2 Visual language (keep it consistent — "official paper form")

- Page background `bg-stone-50 text-slate-900`; cards `bg-white border-slate-200 rounded-xl p-5 shadow-sm`; recessed blocks `bg-stone-50 border-slate-200 rounded-lg`; inputs/buttons `rounded-lg`; pills `rounded-full`; never shadows larger than `shadow-sm`.
- Semantic colour roles (never colour alone — always text/icon too):
  - **Emerald** = brand, primary action, verified lookup, links.
  - **Amber** = AI-generated content and AI warnings.
  - **Slate/neutral** = plain manual template, neutral metadata, empty states.
  - **Red** = errors and safety callouts.
  - **Sky** = informational notes (e.g. generic-city guidance).
- Accent-stripe motif on result cards: AI cards `border-l-4 border-l-amber-400`; verified routing `border-l-4 border-l-emerald-600`; manual template cards use a neutral stripe (e.g. `border-l-4 border-l-slate-400`), **not** amber or emerald.
- Typography: page `h1` `text-3xl font-bold tracking-tight sm:text-4xl` (secondary pages `text-2xl sm:text-3xl`); section `h2` `text-base font-bold text-slate-900`; body `text-sm leading-relaxed text-slate-800`; hints `text-xs text-slate-600`; counters `text-xs tabular-nums`. No `uppercase`/`tracking-wide` on localized/Devanagari text (apply only for `en` or drop).
- Focus: buttons/links `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700` (or `-800` on emerald); inputs `focus-visible:border-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-600`. Add these to every interactive element, including nav links, `<summary>`, source links, NotFound link, history actions, file input label if ever added.
- Spacing/layout: main `max-w-3xl px-4 py-8 sm:py-12`; header/footer `max-w-5xl` (do not change layout structure unnecessarily); page sections `space-y-6` or `space-y-10`; card padding `p-5 sm:p-6`; mobile-first, only `sm:` breakpoints; `flex-wrap` on action rows; primary actions `w-full sm:w-auto` where appropriate.
- Do not introduce gradients, glassmorphism, purple/indigo accents, decorative blob backgrounds, emoji, or icon-only meaning. No dark mode.

### 8.3 Required CSS additions in `src/index.css`

Only add what utilities cannot express:

- **Self-hosted Devanagari font (implemented):** `NotoSansDevanagari` woff2 files plus `InstrumentSans` files and their OFL licences are in `public/fonts/`, with `@font-face` + `font-display: swap` and system fallbacks in `src/index.css`, plus font-family on `html`/body. CSP is `font-src 'self'` — **no font CDN or external origin**.
- **Print sheet CSS:**
  - `@page { size: A4; margin: 16mm; }`
  - `@media print { ... }`: white background, black text, hide app chrome (header, nav, skip link, footer, buttons, status/loading, edit controls), remove shadows/rounded corners where they hurt print, use comfortable line-height (approx. 1.6–1.8), avoid `letter-spacing`, keep `break-inside: avoid` on sections/blocks. Tailwind `print:hidden` / `hidden print:block` utilities are fine for simple cases; global rules can handle page size and chrome.
  - Print sheet must print full read-only text, never a clipped `<textarea>` value.
  - Verify actual print preview in Chrome/Edge for English, Hindi, Marathi.
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` to suppress animations/transitions/spinners (or use `motion-safe:animate-spin` plus transition overrides). Textual loading state must remain visible.
- **Wrapping:** ensure long unbroken user/AI text wraps (`break-words` / `overflow-wrap: anywhere` on content blocks) at 320 px and 400% zoom.

### 8.4 CSP constraints (`vercel.json` — do not edit)

```text
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
img-src 'self' data:; font-src 'self'; connect-src 'self';
frame-ancestors 'none'; base-uri 'self'; form-action 'self'
```

- No external scripts, fonts, images, or API origins.
- `img-src 'self' data:` means if photo previews are ever added, use `FileReader` data URLs — `URL.createObjectURL()` (`blob:`) is blocked unless CSP is changed (not in this pass).
- No inline `<script>`; `style-src` allows inline styles for React style attributes/fallback copy.

---

## 9. Required Screens and User Journeys

### 9.1 Report form (`/`) — AI journey

1. User lands on `/`; `<h1>` and intro visible; description, city select (`other` default), optional local category select (default `other`), consent checkbox (unchecked by default), submit button, privacy summary, how-it-works cards.
2. Typing persists the draft description (and city/category) to `sessionStorage` so navigating to `/privacy` or refreshing does not wipe it; **consent is never persisted**. Live character count shows used / 2000; a visible minimum hint (at least 10 characters) must be readable before submitting — do not hide the reason behind a disabled button. Continue to disable submit only if length > 2000 / submitting; if under 10 when clicked, show the accessible inline error and focus it. (Or keep disabled state but show explicit visible guidance — the user must never see a dead button with no explanation.)
3. User ticks consent; may click "Read what is sent" → `/privacy`; returning restores the draft but consent must be re-ticked (never stored).
4. Submit: validate length and consent; show `aria-busy`, disabled button with spinner (`motion-safe:animate-spin`) and a persistent polite live-region message ("Analysing… this can take up to 20 seconds" localized). Call `analyzeIssue` with the exact four-key payload (client adds `consentAccepted: true`). Enforce a ~30 s client abort timeout; reset loading in `finally`.
5. Success: save input + AI result, navigate `/result`; route focus/title update.
6. Failure: show localized error in an alert, focus alert, preserve all form values, keep consent state for the attempt, offer "Try again" and, for fallback-eligible codes, "Use a plain template instead". For `RATE_LIMITED`, show the actual wait from `retryAfterSeconds` and disable/annotate submit while waiting; do not always say "a minute". For `CONSENT_REQUIRED`, link error to the checkbox and focus it.

### 9.2 AI result (`/result`)

1. If neither valid router state nor stored result exists, redirect to `/` cleanly (prefer declarative `<Navigate replace />` or immediate effect; avoid a long blank frame).
2. Page `<h1>` is the amber banner "AI-assisted draft — not submitted" (or a clearly equivalent page heading; keep exactly one `h1` and logical `h2`/`h3`). Body explains no complaint is registered.
3. Safety callout (when `analysis.safetyRisk` is non-null): red card, heading, model-generated safety text **with AI provenance** (add `ProvenanceTag variant="ai"` or clear "AI-generated" label), and localized advice to contact emergency services first if anyone is in danger. Do not invent emergency phone numbers unless curated/localized and verified; the existing generic advice is fine.
4. Analysis card: amber stripe, "Analysis" heading + `ai` tag; severity chip with text + icon (low slate, medium amber, high red); category chip (`routing.categoryLabel`); issue summary; "details worth adding" list when `missingInformation` is non-empty. Do not show `confidence` as a trust score (P1-05).
5. Complaint draft card: amber stripe, heading + provenance tag (`ai` or `ai-edited` after edits). Original description in `<details>` (with focus ring). Editable fields for **title**, **body**, **requested action** (Section 9.3). Copy button copies current values as `title + "\n\n" + body + "\n\n" + requestedAction`; print button; save-to-history button.
6. Routing card: emerald stripe, "Where to file it" + `verified` tag. Generic-city note when `isGenericFallback`; department, office hint, reporting steps (`<ol>` with decorative numbers hidden from AT), checklist, filing channel name/note, portal link only when `url` present (`target="_blank" rel="noopener noreferrer"`, accessible new-tab cue or same-tab choice), escalation, sources list and last-verified `<time>`. All localized in `input.locale`.
7. Actions: Edit the report (restores input incl. category to `/` and persists the draft), Start a new report (clears result **and** input; history unaffected), plus print/save/copy. Disclaimer at the bottom. No "Submit" action anywhere.

### 9.3 Editable draft (new)

- Render real labelled inputs/textareas: Title (single-line or short textarea), Complaint body (textarea, preserves line breaks), Requested action (textarea/input), each with a visible `<label>`, current value, and character guidance matching `LIMITS` in `shared/analysis-schema.ts`: title 140, body 3000 (minimum 200 for AI output, but citizen edits are theirs — show guidance, don't silently truncate pasted text), requestedAction 320. Use `aria-describedby` for hints/counters, `aria-invalid` on over-limit, and announce overflow via polite status or on blur/submit.
- Edits are controlled and live: copy, print, save-to-history and print sheet use current edited values. Persist edits into the stored result (sessionStorage) so refresh keeps them. Set `lang={input.locale}` on the editable content region/fields.
- On first edit, set `editedByUser = true` and switch the draft provenance tag to `ai-edited` ("AI-generated · edited by you") — keep the amber AI stripe. For manual templates there is no AI tag; the neutral manual tag stays, optionally with "edited by you" if you add a localized variant (must remain clearly non-AI).
- Do not silently reset edits on language switch, navigation (except explicit Start over), or error. No server call is needed for edits.

### 9.4 Manual fallback journey (new)

- Trigger: from a fallback-eligible error on `/` (button "Use a plain template instead", or similar localized action). Never auto-navigate without the user clicking; never show it on success; never label it AI.
- Build a deterministic `ComplaintDraft` from the user's own trimmed description and selected category (default `other`) and `locale`; resolve `routing` locally via `resolveRouting(categoryKey, cityKey, locale)` from `shared/departments.ts` (validate category with `isCategoryKey`). Use localized template title/body/requested action; **do not fabricate details, severity, confidence, safety analysis, departments or links**. No analysis object, no `meta`, no `aiGenerated` flag.
- Navigate to `/result` with a distinct stored kind (e.g. `kind: 'manual'`). Suggested internal shape (frontend-only):
  ```ts
  type StoredOutcome =
    | { kind: 'ai'; input: ReportInput; data: AnalyzeData; meta: AnalyzeMeta; editedByUser?: boolean }
    | { kind: 'manual'; input: ReportInput; routing: Routing; complaint: ComplaintDraft; createdAt: string; editedByUser?: boolean }
  ```
  `isStoredResult`/guards must distinguish the two; a manual record must **never** pass as an AI result or render AI tags.
- `/result` manual view: neutral banner ("Plain complaint template — not submitted" localized), sky info note explaining AI was unavailable/disabled and this template was built from the user's own words (no automatic disclaimer that it wasn't AI), `ProvenanceTag variant="manual"`, editable draft, copy/print/save-to-history, verified routing card (routing is still curated — `verified` tag is truthful), Edit, Start a new report, and "Try AI again" (returns to `/` with input preserved). No safety/severity/analysis sections.
- The plain template title/body/action should be useful when pasted into a portal: e.g. localized "Complaint: {category}" title, body combining a localized subject/category line with the citizen's description verbatim, and a generic localized requested action. Do not include "submitted" claims or invented reference numbers.

### 9.5 Local history (`/history`, new)

- Add `/history` route inside `Layout`; nav link localized. Do not add the link if the feature is not working.
- Save: explicit "Save to history" button on `/result` (AI and manual). Saving the same in-session result twice must not create duplicate records (update or disable after saving). Show a polite status ("Saved to history"). **Do not auto-save** on submit, copy or print — the architecture privacy rule says history is saved only when the citizen chooses to save/export.
- Storage: `localStorage` key namespaced and versioned, e.g. `civicsathi:v1:history` (recommended shape `{ version: 1, items: HistoryItem[] }`). Cap at 20 records; when adding beyond the cap, drop the oldest. Store text + metadata only (id, createdAt ISO, kind `'ai' | 'manual'`, locale, cityKey, categoryKey, input, draft/result snapshot, routing snapshot or recomputable fields, editedByUser). **Never store images, data URLs, base64, or AI provider metadata that is not needed.** Try/catch all storage access; validate parsed shapes strictly on read; drop/ignore corrupt entries; surface quota/unavailable errors in a visible non-blocking status (do not silently fail).
- List: newest first; each item shows title, localized date (`<time dateTime>`), provenance (AI / AI-edited / plain template) as text, and department/category; actions Open (navigates to `/result` with the record), Re-export (open result and let user print), Delete (per-item, unique accessible name including title; inline confirm or undo, focus moves sensibly). "Clear history" with confirmation. Show a polite status after delete/clear. Empty state explains no saved reports and links to `/`.
- Privacy page must disclose local history storage and how to clear it. Start over clears the current working result/input but does **not** delete saved history.

### 9.6 Privacy (`/privacy`)

- Keep existing paragraphs and accurate claims. Add a localized paragraph covering: draft/result kept in tab `sessionStorage` for refresh survival; locale preference in `localStorage`; saved history in `localStorage` only when the citizen clicks save; how to delete items/clear history; no account/upload/server database in this phase. Do not claim "nothing is stored" once local storage is added.

### 9.7 Print / Save as PDF journey

- On `/result` add a real button labelled e.g. "Print / Save as PDF" (localized) with persistent helper text: "Opens your browser's print dialog — choose Save as PDF." (localized). Calling `window.print()` only. Never show a fake "PDF saved" status; never claim a file was downloaded. Focus stays on the button after the dialog closes.
- Render a print-only `PrintSheet` (hidden on screen, visible in print) using current edited draft values; alternatively style the result page and provide a dedicated print block — **do not add a new route** for this pass. The print sheet contains:
  - Title of complaint; localized print date (current date; optionally a "Prepared on" date for history records); language label.
  - Banner: "AI-assisted draft — NOT submitted" for AI results, or "Plain complaint template — NOT submitted" for manual results; provenance label (`AI-generated`, `AI-generated · edited by you`, or `Plain template — no AI`).
  - Complaint body (full, read-only, preserving line breaks) and requested action.
  - Routing block: department, office hint, reporting steps, filing channel name/note/URL, escalation, evidence checklist, sources, last verified date, generic-fallback note if applicable.
  - App-rendered footer/disclaimer: draft prepared with CivicSathi AI; **not submitted by CivicSathi AI**; review facts and file yourself. Localized in all three languages.
- Print CSS: hide header/nav/skip/footer chrome/buttons/status/upload/draft-editing controls; black-on-white; A4; sections avoid breaking mid-block; `lang={input.locale}` on Devanagari blocks; readable line-height; no letter-spacing on Hindi/Marathi. Test print preview/saved PDF in Chrome/Edge for English, Hindi and Marathi.
- If history "Re-export" is used, open the record on `/result` and use the same print path.

### 9.8 Routes, titles, focus and language

- Every route sets a localized `document.title`; on client-side navigation move focus to the new page's `h1` (`tabIndex={-1}`) or `<main>` (`tabIndex={-1}`) and scroll to top. Ensure skip link moves focus to `main`.
- On route change, focus must not remain on a removed button. Do not trap focus. The first load should not produce an unexpected focus jump beyond normal document start; route transitions should.
- When switching UI language on `/result`/`/history`/`/privacy`, UI labels update; stored result content remains in its original locale with correct `lang` and an explanatory note on result. Do not silently claim the draft was translated.

---

## 10. Image Upload Requirements — Implemented vs Future Backend Capabilities

### 10.1 Implemented today (Phase 1 + this pass)

- **No image upload UI exists.** `ReportPage` has only description, city, consent (plus the local-only category selector from this pass). Do not add a file input, drag-and-drop zone, camera button, preview, or "photo coming soon" interactive control.
- **`AnalyzeRequest` has no image field**, and `shared/validate-request.ts` rejects unknown fields. `MAX_BODY_BYTES` is **8 KB**, so any real image payload would be rejected before provider logic.
- `AnalysisResult.imageUsable` exists in the schema and is always `true` for text-only requests; it is reserved for a future photo path. The browser guard in `src/lib/api.ts` does not currently check it; do not render it.
- `API_ERROR_CODES` includes `IMAGE_TOO_LARGE` and `UNSUPPORTED_IMAGE`, and `messages.ts` has translations for both saying "Photo upload is not supported yet." The analyze handler **never emits** these codes today. Keep the translations honest; do not wire error paths for an impossible request.
- Home copy `home.intro` explicitly says "No account, no photo, no cost." Keep it accurate for this pass.
- Privacy copy says only text + language + city are sent to the AI service; keep that accurate.
- Local history must store **no images** (only text/metadata).

### 10.2 Provider gate status (external dependency, not a frontend task)

- **Updated 25 Dec 2026:** Gemini text spike passed 3/3 on `gemini-3.5-flash-lite`, and the 10-case synthetic live eval now exited **PASS 10/10** after bounded 503 retries (category accuracy 10/10, safety-risk recall 4/4, injection PASS, low-confidence PASS, zero safety-lint interventions, zero provider errors/retries — `docs/DECISIONS.md` P1-17). The text-only provider quality gate is passed on synthetic cases only, not real citizen complaints. Photo analysis is **not built and not shipped**; the app remains text-only and the UI says so (no image was ever evaluated).
- Cloudflare Workers AI is built but untested (no credentials) and not wired into the app flow. Do not wire it from the frontend.

### 10.3 Future backend prerequisites (do not implement now; flag to owner)

To ship photo analysis later, backend + shared contract work is required first, including at least: request schema/whitelist accepting one image (multipart or bounded base64 with a redesigned body cap well above 8 KB), server-side magic-byte/type/size validation, prompt and provider multimodal support, updated response handling for `imageUsable=false` / non-civic images, new error emissions (`IMAGE_TOO_LARGE`, `UNSUPPORTED_IMAGE`), provider-gate evidence, and security/privacy review (free-tier PII warning, no identity documents). None of this is in scope for Freebuff now; any such change would touch forbidden files and must be a separate backend task.

### 10.4 Frontend acceptance criteria for a future photo feature (for reference only)

If the backend later ships and the owner approves:

- Optional single image input (`accept="image/jpeg,image/png,image/webp"`, `capture="environment"` optional), native focusable input or labelled control; never drag-drop-only; no `display:none` without an accessible labelled trigger.
- Client-side downscale/compression before upload; show "Preparing photo…" with `Loader2`/polite status; MIME/size validation before sending; errors in `role="alert"`, linked via `aria-describedby`/`aria-invalid`, stating accepted formats/limits; focus not lost; remove/replace buttons with accessible names and ≥ 24 px (prefer 44 px) targets; preview `<img>` with localized alt; use `FileReader` data URL or update CSP deliberately (`img-src 'self' data:` currently blocks `blob:`).
- Consent copy explicitly names the photo as sent to the AI; consent remains unchecked by default and the error is linked to the checkbox.
- Update `home.intro`, `form.consent`, `privacy.*`, `errors.IMAGE_TOO_LARGE`/`UNSUPPORTED_IMAGE` in all three locales, and update `AnalyzeInput`/client validation (`imageUsable`) in the same change; keep history free of images; never fake image analysis when provider/backend lacks support.
- Until all of that exists, the only correct frontend state is **text-only with honest "no photo" copy and no upload control**.

---

## 11. Accessibility and Responsive Requirements

Target: **WCAG 2.2 Level AA** on modern Chrome/Edge (primary demo), keyboard and screen-reader (NVDA) usable, mobile-first 320 px and 400 % zoom. Existing passing patterns to preserve: landmarks (`header`, labelled `nav`, `main`, `footer`), one `h1` per page with logical headings, visible skip link, visible labels + `aria-describedby` + character count on description, native labelled city/consent controls, text + icon provenance/severity cues, errors with text + icon, `aria-hidden` on decorative icons, `aria-busy` on submit, external links with `noopener noreferrer`, no `dangerouslySetInnerHTML`, viewport allows zoom (no `maximum-scale`/`user-scalable=no`).

### 11.1 Required fixes and new requirements

**Navigation, titles, language**

- Localize `Skip to content` and `aria-label="Primary"`; add `lang="hi"`/`lang="mr"` on Devanagari language `<option>`s.
- On every route change update `document.title` (localized) and move focus to `h1` (`tabIndex={-1}`) or `<main>`; add `tabIndex={-1}` to `<main>`; scroll to top. Reset focus declarations/state appropriately. Ensure page transition does not leave focus on a removed element.
- Add explicit `focus-visible` rings to nav links, `<summary>`, source links, NotFound link, focusable error/alert containers, history actions, and every new control.
- Active nav state must not rely on colour alone: keep `aria-current` (NavLink) and add a visible underline/border/shape cue.
- `lang` on generated/manual content and editable draft regions must be `result.input.locale`, even when UI locale differs; explain language mismatch visibly.
- On result, `h1` should be the page's primary heading; avoid an unclear heading hierarchy (currently the amber banner is `h1` and the visible result title is `h2`). Keep one `h1` and logical descending headings.
- Step numbers inside `<ol>` are decorative because real `<ol>` numbering exists — mark number spans `aria-hidden="true"` (same for report page step numbers if decorative).
- External links opening a new tab need an accessible "opens in a new tab" cue or should open in the same tab; keep `rel="noopener noreferrer"`.

**Form and errors**

- Show the minimum-length requirement (10 characters) visibly before submission; never present a disabled submit button without explaining why. Make the inline min-length hint reachable through normal interaction (either allow click and show accessible error, or keep button enabled when only min-length is missing and handle submit error). Remove inline hard-coded locale ternaries; use `messages.ts`.
- Consent error must be associated with the checkbox: `aria-invalid={errorCode === 'CONSENT_REQUIRED'}` and `aria-describedby` pointing to the error/help text; focus the error summary or checkbox appropriately.
- Error summary/alert: `role="alert"`; after a failed submission move focus to the alert (tabIndex -1) or error summary, keep user input, announce once. Offer retry.
- Loading: persistent polite `role="status"` live region with honest wording ("Analysing… this can take up to 20 seconds"); spinner `motion-safe:animate-spin`; `aria-busy={submitting}` on the form/region; reset on success/error/abort. Add ~30 s client abort timeout; map to `TIMEOUT`; never spin forever. No fake progress bars.
- `RATE_LIMITED`: display wait derived from `retryAfterSeconds` (seconds/minutes/hours using localized formatting), disable submit during wait with visible explanation, or provide a clear countdown; do not hard-code "one minute" for daily-cap waits.
- Draft preservation: persist description/city/category to sessionStorage on change (with safe guards), never consent; restoring corrupted storage must not crash or send invalid values.

**Editable draft**

- Real visible labels for title, body, requested action (no placeholder-only labels); hints/counters via `aria-describedby`; over-limit errors via `aria-invalid` + message; do not silently truncate pasted text; preserve line breaks; set `lang` to content locale.
- Copy announces success/failure exactly once (avoid the current button-label + live-region duplicate); keep focus on the button; on failure show selectable text guidance.
- Provenance stays visible and truthful after edit ("AI-generated · edited by you"); manual never shows AI tags; `ProvenanceTag` always includes text, not colour only.

**Manual fallback**

- Visible localized label "Plain template — no AI" (text); "not submitted" banner; no AI badge/analysis/severity; explain why AI was unavailable; keep input; accessible "Try AI again"; when the manual result loads via navigation, focus the new heading or announce via polite status; spinner stops and `aria-busy` resets.

**Print / PDF**

- Real button with persistent helper text explaining it opens the browser print dialog → Save as PDF; never claim success/"PDF saved"; focus remains on the button after dialog closes.
- Print-only sheet outputs full untruncated draft, banner, provenance/manual label, department block, checklist, disclaimer and "not submitted" footer; hides app chrome/buttons; correct `lang`; black-on-white; no colour-only meaning; sections avoid breaking mid-block; verify Chrome/Edge print preview in English/Hindi/Marathi with selectable text.

**History**

- Semantic list; each item has a heading/title, localized `<time dateTime>`, provenance text; unique accessible action names ("Open complaint: <title>", "Delete complaint: <title>", etc.); delete/clear confirmation or undo with sensible focus movement (next item or empty-state heading); status messages via persistent `role="status"`; storage failures surfaced non-blockingly; explicit empty state; no dead nav link.

**Visual accessibility**

- Contrast fixes:
  - Placeholder `placeholder:text-slate-400` on white is ~2.6:1 → fails 4.5:1; use `placeholder:text-slate-600` (or at least slate-500) and verify.
  - Control boundaries `border-slate-300` on white (~1.5:1) and checkbox `border-slate-400` on `bg-stone-50` (~2.4:1) fail non-text 3:1 → use darker borders (e.g. `border-slate-500`/`border-slate-600`) and re-verify.
  - `text-slate-500` small text sits around 4.5–4.8:1; use `text-slate-600` for essential small text (counters, disclaimers) to stay safely above AA on `stone-50`/white.
  - Keep focus ring contrast strong; verify all colour pairs with axe DevTools/Lighthouse or a contrast checker. Do not rely on colour alone for active nav, severity, provenance, errors or status.
- Touch targets: every interactive control ≥ 24×24 px (AA 2.5.8); prefer 44×44 px for primary actions, nav links, language select, checkbox label row, buttons, history actions. Increase current ~28 px language select and small summary/nav targets.
- Reflow: at 320 px viewport and 200%/400% zoom, no horizontal scrolling; header wraps; action rows wrap; long unbroken user/AI text wraps (`break-words`/`overflow-wrap: anywhere`); textarea/print block don't overflow.
- Reduced motion: honour `prefers-reduced-motion: reduce` for spinner/transitions; keep textual state.
- No dark mode required; no external font CDN.

### 11.2 Manual verification checklist (no new test dependencies required)

- Keyboard only: Tab through skip link → header/nav/language → form → submit; Enter/Space activate; no focus traps; after every route change focus visibly lands on the new heading/main; all new controls have focus rings; history delete/confirm usable by keyboard.
- Screen reader (NVDA + Chrome on Windows recommended; VoiceOver optional): landmarks/headings; description label/hint/count/error association; consent error; loading + 20 s status; result sections/heading focus; copy announced once; manual label "Plain template — no AI"; edited provenance; history action names; `html lang` and content `lang` across en/hi/mr; print helper not claiming download.
- Zoom/reflow: 320 px width and 200%/400% zoom on `/`, `/result`, `/privacy`, `/history`; no horizontal scroll or clipped controls.
- Contrast/non-colour: axe/Lighthouse; placeholder, borders, checkbox, muted text, badges/links; colour-vision/high-contrast emulation.
- Reduced motion emulation.
- Language switch on form and result; no hard-coded English; mismatch note visible on result; skipped strings localized.
- Error paths: offline submit, blocked API, forced timeout, 9-character input, unticked consent, 429 with real wait, storage failure (simulate quota/disabled storage via DevTools).
- Print: Ctrl+P Chrome/Edge in English/Hindi/Marathi; chrome hidden; full draft visible; correct provenance/manual label; clean page breaks; saved PDF text selectable.

---

## 12. Security and Privacy Requirements

- **No secrets in the browser.** Never add provider keys, salts, service-role keys, or server env values to `src/`, `public/`, `index.html`, or any `VITE_` variable. Never read/print `.env.local`. Server env contract stays server-only (`AI_API_KEY`, `AI_PROVIDER`, `AI_MODEL`, `AI_ENABLED`, `AI_DAILY_GLOBAL_LIMIT`, `IP_HASH_SALT`, optional Cloudflare vars). `.env*` is gitignored; do not change `.gitignore`.
- **Only talk to same-origin `/api/*`.** The browser must never call Gemini, Cloudflare, Supabase, or any external API directly. Do not add analytics, trackers, CDNs, remote fonts, or third-party scripts. CSP (`vercel.json`) allows only `'self'` + `data:` images; do not edit CSP.
- **Keep the real API call.** Do not mock `analyzeIssue`, do not intercept or replace it with canned output, do not add a demo-mode toggle. Manual fallback is deterministic, clearly labelled, and only invoked by explicit user action on failure.
- **Never claim submission/filing.** All banners, print sheet, history labels and new copy must say draft/not submitted and never invent complaint/ticket/reference numbers. Manual template is not AI. Do not add a "submitted" status or "filed" action. If user-edited text contains claims, that is their text in their draft; don't amplify it with app claims.
- **Output rendering:** plain React text only; no `dangerouslySetInnerHTML`, no `innerHTML`, no `eval`, no `new Function`, no HTML string concatenation into the DOM. The backend already strips model URLs/submission claims; frontend must not render raw `error.message` or raw model metadata.
- **Links:** only render routing/source URLs from `routing.filingChannel.url` / `routing.sourceRefs`; validate `http:`/`https:` if defensive (data is curated). Keep `target="_blank" rel="noopener noreferrer"` if opening new tabs (or use same tab). Never render model-provided links (none should exist after lint).
- **Storage:** `sessionStorage`/`localStorage` text + metadata only; never images, data URLs, base64, auth tokens, consent, or secrets. Validate parsed JSON shapes before use; catch JSON/storage exceptions; cap history (20); namespace/version keys (`civicsathi.*` / `civicsathi:v1:history`); provide delete/clear. No server-side persistence. Local storage is readable by any script on the origin — keep CSP strong and never store sensitive data. Privacy page must disclose local storage accurately.
- **Consent:** required checkbox unchecked by default; never pre-checked; never persisted across reload/route; `consentAccepted: true` sent only when the citizen submits after clicking submit. The API enforces it too.
- **PII/free-tier warning:** keep the existing copy warning not to include names/phone numbers and the honesty that free AI tiers may use content; do not add real personal document uploads. Do not log user text to console or external services. Remove any accidental `console.log` of descriptions/results; no debug statements shipping.
- **Input handling:** trim before sending; enforce 10–2000 client-side UX while server remains authoritative; reject/handle unexpected values; no `any` casts that bypass shape validation; use `isCategoryKey` and guards for restored/selected categories; avoid prototype-pollution-style merges of untrusted JSON.
- **Error handling:** user-facing errors are localized by code only; never show stack traces, provider details, request IDs unless the owner asks; errors don't leak key presence beyond existing health endpoint (which frontend does not call). HTTP error bodies from non-JSON responses map to `NETWORK`/`UNKNOWN` as today.
- **Git hygiene:** do not commit secrets, `.env.local`, or generated build output. Do not stage/commit unrelated existing uncommitted changes. `dist/` is build output and ignored.

---

## 13. Files Freebuff May Modify

Only these paths may be changed/created (path names relative to repository root):

**Existing frontend files:**

- `src/App.tsx` — add `/history` route; route title/focus wiring if placed here.
- `src/components/Layout.tsx` — nav/history link, localized labels, accessibility/focus fixes, title/lang handling.
- `src/components/CopyButton.tsx` — single-announcement fix; current-text prop.
- `src/components/ProvenanceTag.tsx` — add `'ai-edited'` and `'manual'` variants/labels.
- `src/features/report/ReportPage.tsx` — form UX, draft persistence, min hint, timeout/loading, retry/rate-limit, fallback action, local-only category.
- `src/features/report/ResultPage.tsx` — AI/manual discriminated rendering, editable draft, print sheet/action, save-to-history, language note, edit/start-over fixes, provenance, accessibility.
- `src/features/report/PrivacyPage.tsx` — local-storage disclosure.
- `src/features/report/result-storage.ts` — versioned/discriminated session storage, guards, `clearInput`, draft persistence helpers.
- `src/i18n/messages.ts` — add/update new keys in `en`, `hi`, `mr`; keep key parity.
- `src/i18n/LocaleContext.tsx` — optional `useLayoutEffect`/locale handling; keep provider API.
- `src/i18n/locale-context.ts` — optional interpolation helper types only.
- `src/lib/api.ts` — client abort timeout, optional `TIMEOUT` code, stricter guards (no request contract change).
- `src/index.css` — print CSS, reduced-motion CSS, optional `@font-face`; keep Tailwind import.

**New frontend files (recommended/required):**

- `src/components/ui.tsx` (or small files under `src/components/`) — shared Button/Card/Alert/Field primitives.
- `src/features/report/DraftEditor.tsx`, `PrintSheet.tsx`, `manual-template.ts`, `report-format.ts` (names flexible; keep under `src/features/report/`).
- `src/features/history/HistoryPage.tsx`, `history-storage.ts` (or similarly named files under `src/features/history/`).
- Additional pure helpers under `src/lib/` if needed (e.g. `format.ts`).
- `public/fonts/**` — only for self-hosted Noto Sans Devanagari woff2 + license text, if obtained.
- `tests/frontend-*.test.ts` — **new** Vitest files for pure frontend logic (manual template builder, history storage with injected/mocked storage, formatted copy/print text, client timeout/error mapping with mocked `fetch`, guards). Do not modify existing tests or add dependencies. Node-environment tests only.

**Git:** do not stage or commit unless the owner explicitly asks. Do not touch `dist/` manually; `npm run build` may regenerate it (ignored).

---

## 14. Files Freebuff Must Not Modify

- `api/**` — every backend handler, provider client, adapter, runtime, env parsing, rate limiter. **No API contract changes.**
- `server/**` — dev API plugin (`server/dev-api.ts`).
- `shared/**` — all shared contracts and data: `types.ts`, `validate-request.ts`, `analysis-schema.ts`, `departments.ts`, `output-lint.ts`, `text.ts`, `data-meta.ts`, `eval-cases.ts`. Do not edit `TRANSLATIONS_REVIEWED`, category data, limits, or validation rules.
- `scripts/**` — `eval.ts`, `spike.ts`; do not run live provider eval/spike as part of this frontend task.
- Existing tests: `tests/analysis-schema.test.ts`, `tests/analyze-handler.test.ts`, `tests/departments.test.ts`, `tests/eval-set.test.ts`, `tests/helpers.ts`, `tests/output-lint.test.ts`, `tests/providers.test.ts`, `tests/rate-limit.test.ts`, `tests/validate-request.test.ts`. (Only new `tests/frontend-*.test.ts` files are allowed.)
- `package.json`, `package-lock.json` — no new dependencies/scripts; do not upgrade versions.
- `vite.config.ts` — do not add plugins/proxies or alter the dev API plugin setup.
- `vercel.json` — do not change rewrites, CSP, headers, or `maxDuration`.
- `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `tsconfig.api.json` — do not relax strictness or change includes.
- `.oxlintrc.json`, `.gitignore` — do not change lint rules or ignore rules.
- `.env.example`, `.env.local`, and every `.env*` file — never edit, read values from, or disclose. Never add secrets.
- `index.html` — leave static `lang="en"`, viewport, metadata/title setup unchanged; route titles are set at runtime.
- `docs/**` (`ARCHITECTURE.md`, `DECISIONS.md`, `RISKS_AND_FREE_TIER_LIMITS.md`), `README.md`, `DEVELOPMENT_PLAN.md` — owner-managed; report any doc updates needed instead of editing.
- `dist/**`, `node_modules/**`, `.git/**` — never manually edit build output/dependencies/git internals. Do not run destructive git commands or reset the existing uncommitted Phase 1 changes.
- Do not create routes or endpoints other than `/history` and the existing `/`, `/result`, `/privacy`; do not create `api/explain-document.ts` or any photo endpoint.

---

## 15. Acceptance Criteria

### 15.1 Automated gates (must pass before the task is called done)

Run from repository root and include the exact results in the completion report:

- [ ] `npm run typecheck` — exit 0 (app + node + api projects; strict).
- [ ] `npm run lint` — exit 0 (no new warnings/errors; Oxlint react hooks rules respected).
- [ ] `npm test` — all tests pass (at brief time 91 existing + new frontend tests; current verified: **23 files / 190 tests passed**).
- [ ] `npm run build` — exit 0 (bundle builds; no unexpected size explosion; no secrets in `dist/` — quick string scan for key patterns if needed, never print `.env.local`).
- [ ] No new dependencies added; `package.json` / `package-lock.json` unchanged.
- [ ] `git status --short` shows no changes outside the allowed paths in Section 13; existing Phase 1 changes are preserved (no deletions/reverts).

### 15.2 Functional acceptance

- [ ] Existing text-only AI flow still works end-to-end through real `POST /api/analyze-issue` (no mocks): request body has exactly `description`, `locale`, `cityKey`, `consentAccepted: true`; category selector is **not** sent; success renders banner, safety callout when present, analysis, editable draft, copy, routing card, sources.
- [ ] Draft is editable (title/body/requested action); edits persist across refresh within the tab; copy uses edited text; print uses edited text; after first edit provenance shows "AI-generated · edited by you" (localized) and never loses the amber AI stripe.
- [ ] "Print / Save as PDF" calls `window.print()` only; helper text explains the browser dialog; print preview hides app chrome/buttons and shows a complete, untruncated, readable print sheet with not-submitted/disclosure footer, correct language attributes, and correct AI/manual provenance; verified in English, Hindi and Marathi.
- [ ] Manual fallback exists for fallback-eligible errors, is only triggered by explicit user action, uses the citizen's text + selected category + curated routing, is clearly labelled "Plain template — no AI" / "not submitted", has no AI tags/analysis, is editable/copyable/printable/saveable, offers "Try AI again", and is stored/guarded distinctly from AI results.
- [ ] Local history works from `/history`: explicit Save to history (no auto-save), no duplicate on repeated save, cap 20, open, re-export, per-item delete, clear-all confirmation, empty state, storage errors surfaced, text/metadata only (no images/base64), strict guards on read; privacy page discloses local storage accurately.
- [ ] Form: live visible min-length guidance (10 chars) and max 2000; no unexplainable disabled submit; draft survives privacy navigation and refresh; consent never persisted and required; consent error associated with checkbox; start-over clears both current result and input (form is genuinely empty); Edit restores description/city/category; local history is not cleared by start-over.
- [ ] Loading state: persistent polite status, spinner + `aria-busy`, ~30 s client abort timeout mapped to a localized error, double-submit prevented, state resets on all paths; errors keep input, focus alert, offer retry.
- [ ] Rate limit shows real wait from `retryAfterSeconds` (not always "a minute"), handles large daily-cap seconds sensibly, disables/annotates submit while waiting; retry-eligible errors offer retry.
- [ ] Every route has a localized `document.title`; route changes move focus to heading/main and scroll to top; skip link works; no blank screens on `/result` missing state (redirects promptly).
- [ ] Language switch updates all UI labels; language options have `lang`; generated/routing content keeps its original locale with `lang` and a visible mismatch note on `/result`; no hard-coded English left in skip link, nav aria-label, min-length hint, or new UI.
- [ ] No image upload UI added; `home.intro`/`errors.IMAGE_*`/privacy statements remain honest about text-only; no fake "photo unsupported but click here" control.

### 15.3 Accessibility, responsive and honesty acceptance

- [ ] Keyboard-only walkthrough passes; focus visible on all new/existing controls (nav, summary, source links, NotFound, alerts, history, draft fields, buttons); no traps; focus lands on new heading/main after route change.
- [ ] Form fields all have visible labels + hints/counts/errors wired via `aria-describedby`/`aria-invalid`; consent error linked; loading/status and copy feedback announced once; editable draft fields labelled and validated with no silent truncation.
- [ ] Contrast fixes applied (placeholder, input/select/checkbox borders, muted small text, badges/links) and verified; information never conveyed by colour alone (AI/verified/manual tags, severity, active nav, errors, loading); touch targets ≥ 24 px (primary/action controls prefer 44 px).
- [ ] 320 px viewport and 200%/400% zoom: no horizontal scrolling; header/action rows wrap; long unbroken text wraps; print sheet readable and clean.
- [ ] `prefers-reduced-motion` respected; spinner does not animate while loading text remains.
- [ ] Screen-reader/manual checklist from Section 11.2 completed (at least NVDA+Chrome or equivalent; state what was tested and what wasn't).
- [ ] Honesty/privacy scan: no "submitted/filed/registered" claims except truthful negations ("not submitted"); no fake ticket numbers; no fake AI/sample output shown as live; manual template never says AI; no secrets/logging of citizen text; no `dangerouslySetInnerHTML`; no new external origins/fonts/scripts; no changes to API/shared contracts.

### 15.4 Completion report expected from Freebuff

Provide: files changed/created, summary of each feature, test results (`typecheck`, `lint`, `test`, `build`), new test names/count, manual checks performed (browser, print preview en/hi/mr, keyboard/screen reader, 320 px/zoom), any known limitations or items needing owner/native-speaker review, and confirmation that no forbidden files were modified. If anything could not be completed, say so plainly rather than hiding or faking it.

---

*End of handoff (retained historical brief). The frontend pass described here is implemented and verified locally as of 25 Dec 2026 — see the CURRENT STATUS block at the top and `docs/DECISIONS.md` P2-01. No commit, push or deploy has been performed.*
