# CivicSathi AI

**CivicSathi AI** helps citizens understand civic problems, prepare formal complaints, organise supporting evidence, and identify the appropriate government department and reporting instructions — in **English, Hindi, or Marathi**.

Built for **ForgeHacks December 2026** · Track: **AI for Social Good** · Solo developer · Budget: **₹0** · Deadline: **27 December 2026**.

> **Current status: text-only civic complaint-preparation app built and verified locally; live Gemini evaluation passed on synthetic cases; not deployed.**
> Working now: report form → `POST /api/analyze-issue` (server-side provider, validation, output lint, deterministic routing) → result page with an "AI-assisted draft — not submitted" banner, AI analysis, editable complaint draft, browser Print / Save as PDF, and verified department/portal card — in English, Hindi and Marathi. A deterministic plain-template fallback works when AI is unavailable, and saved drafts can be kept in local browser history.
> **Live provider status:** `npm run spike` passed **3/3** English/Hindi/Marathi samples on Gemini `gemini-3.5-flash-lite` (parse + lint clean). The 10-case `npm run eval` **passed 10/10** synthetic cases: category accuracy **10/10**, safety-risk recall **4/4**, injection case **PASS**, low-confidence case **PASS**, zero safety-lint interventions, and zero provider errors or retries. This is synthetic evaluation data, not real citizen complaints. Cloudflare remains untested (no credentials). Nothing is deployed to Vercel.
> **Validation (local):** `npm run typecheck` PASS, `npm test` **23 test files / 190 tests passed**, `npm run build` PASS, scoped Oxlint PASS.
> **Not built:** photo upload/analysis, Supabase persistence or auth, secondary document explainer, and native-speaker-reviewed translations. This is not an official government channel and does not submit complaints. See [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) §14.

> **Integrity rule (non-negotiable):** CivicSathi AI is a **complaint-preparation assistant**. It does **not** submit complaints and must **never** claim that a complaint was officially submitted, registered, or filed. Every generated complaint is clearly labelled as an **AI-assisted draft that the citizen reviews and files themselves**. It is not an official government channel.

---

## Problem and product vision

Citizens often avoid reporting civic issues not because they do not care, but because they do not know **which department is responsible**, **how to write a formal complaint**, or **what evidence to attach** — especially when they are more comfortable in Hindi or Marathi than in English.

CivicSathi AI turns a short description of a civic problem into:

1. A plain-language analysis of the issue (with uncertainty clearly shown).
2. A structured, editable formal complaint draft in the citizen's chosen language.
3. A category-specific evidence checklist.
4. A suggested government department and reporting instructions, resolved from a **closed, curated lookup table** — never invented by the AI.
5. A print-ready complaint sheet that the citizen can print or save as a PDF and file themselves.

Full feature priorities, the original day-by-day plan, and the implementation record are in [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md).

---

## What works now

- **AI-assisted drafting (English / Hindi / Marathi):** one server-side AI call returns analysis, complaint draft, and a closed category key. The server validates and lints the output and resolves routing from curated data.
- **Deterministic manual fallback:** if AI is disabled, rate-limited, or fails, the citizen can explicitly choose a plain complaint template built from their own text, selected category, and curated routing. It is labelled **"Plain template — no AI"** and **"not submitted"**, never as AI output.
- **Editable draft:** title, complaint body, and requested action are editable; edits persist in the browser tab and are used by copy, print, and history. AI provenance switches truthfully to "AI-generated · edited by you".
- **Print / Save as PDF:** a print-only sheet opens through the browser's print dialog (`window.print()`), with an honest note that the user chooses "Save as PDF" there. No PDF library and no fake "PDF saved" claim.
- **Local history:** explicit "Save to history" stores text and metadata only in `localStorage` (versioned, capped at 20, no images/base64). From `/history` the citizen can reopen, re-print, delete an item, or clear all. It is browser-local, not cloud persistence.
- **Reporting guidance:** curated departments, steps, checklists, filing channels, escalation notes, sources, and last-verified date for 7 categories across Nashik and a generic Maharashtra fallback, in all three languages. Other cities receive generic guidance and the UI says so.
- **Privacy and honesty UI:** consent enforcement, pre-send explanation, local-storage disclosure on `/privacy`, "not submitted" banners, AI/verified-lookup provenance tags, and a footer disclosure that Hindi/Marathi copy has not been native-speaker reviewed.
- **Accessibility:** landmarks, visible labels and focus states, route titles/focus management, character counts, `lang` attributes for Devanagari content, print CSS, reduced-motion handling, and self-hosted Instrument Sans / Noto Sans Devanagari fonts.

---

## Technology stack (installed)

| Layer | Technology | Installed version |
| --- | --- | --- |
| UI runtime | React | 19.3.1 |
| Build tool | Vite | 8.4.5 |
| Language | TypeScript | 7.1.2 |
| Styling | Tailwind CSS (CSS-first v4 via `@tailwindcss/vite`) | 4.3.5 |
| Routing | React Router (`react-router`) | 8.5.5 |
| Icons | Lucide React | 1.94.0 |
| Lint | Oxlint (Vite template default) | 1.99.0 |
| Tests | Vitest | 5.1.2 |
| Hosting (configured, not deployed) | Vercel Hobby | — |
| Database / auth / storage (planned) | Supabase Free | — |
| AI (primary, live text eval passed on synthetic cases) | Google Gemini API via AI Studio (`POST generateContent`, structured JSON output); model `gemini-3.5-flash-lite` (provider/script default; the app requires explicit `AI_PROVIDER` and `AI_MODEL`) | server-only client in `api/_lib/providers/gemini.ts` |
| AI (documented backup, untested) | Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct` default, text-only) | selectable with `AI_PROVIDER=cloudflare`; not used in the product flow |

Tailwind CSS 4 is configured the v4 way: the `@tailwindcss/vite` plugin in `vite.config.ts` plus `@import "tailwindcss";` in `src/index.css`. There is no `tailwind.config.js` and no PostCSS config.

---

## Getting started

Requirements: Node.js 20.19+ or 22.12+ (built and verified on Node **26.15.1**), npm, Git.

```bash
npm install
npm run dev       # Vite dev server on http://localhost:5173 — serves the UI and /api/* (dev plugin)
npm run typecheck # tsc -b across src+shared, config+server+scripts and api+shared+tests
npm run lint      # Oxlint
npm test          # Vitest: 190 tests across 23 files
npm run build     # typecheck + production build to dist/
npm run preview   # preview the production build
npm run spike     # real provider smoke test (needs a key in .env.local)
npm run eval      # 10-case live evaluation against the configured provider
```

Copy `.env.example` to `.env.local` only when you have real values. **Never commit `.env.local`** — `.gitignore` excludes every `.env*` file except `.env.example`.

> **Secret rule:** Only non-secret, browser-safe values may use the `VITE_` prefix. Any AI API key is **server-only** and belongs in Vercel Functions environment variables — never in a `VITE_` variable, which Vite embeds into the public JavaScript bundle.

### Running with real AI (owner steps)

The app works without any key — the form, validation, consent, privacy and manual-template paths run, and `/api/analyze-issue` answers `AI_DISABLED` honestly. To turn on live analysis locally:

1. Create a free Gemini API key at <https://aistudio.google.com/apikey> (use synthetic, non-personal text only — free-tier data may be reviewed by the provider).
2. In `.env.local` set:
   ```dotenv
   AI_PROVIDER=gemini
   AI_MODEL=gemini-3.5-flash-lite
   AI_API_KEY=your-key-here
   AI_ENABLED=true
   AI_DAILY_GLOBAL_LIMIT=20
   IP_HASH_SALT=any-long-random-string
   ```
3. Run `npm run spike` and `npm run eval`, then record the real results in `docs/DECISIONS.md` §2. The current recorded run passes 3/3 on the spike and 10/10 on the 10-case synthetic eval. AI Studio dashboard quota figures are still not recorded; keep the app daily cap conservative until checked.
4. Restart `npm run dev` (env is loaded once per dev-server start). `GET /api/health` shows `aiEnabled: true`, `aiConfigured: true`, provider and model, with no key material.

For Cloudflare backup, set `AI_PROVIDER=cloudflare`, `AI_API_KEY=<Cloudflare API token>`, `CLOUDFLARE_ACCOUNT_ID=<account id>`, optionally `AI_MODEL`.

### Local API architecture

Handlers are written once as Web-standard `Request → Response` in `api/_lib/`:

- `api/analyze-issue.ts` and `api/health.ts` are the Vercel Node Function entries; both wrap the shared handlers with `api/_lib/node-adapter.ts`.
- `server/dev-api.ts` is a dev-only Vite plugin (`apply: 'serve'`) that mounts the same handlers at `/api/health` and `/api/analyze-issue` inside `npm run dev` and loads server variables from `.env.local`. No Vercel CLI or login is needed locally, and the plugin is not part of the production bundle.
- `api/_lib/runtime.ts` builds config, provider and rate limiter lazily per warm instance; `api/_lib/http.ts` adds a same-origin check when the `Origin` header is present.

**Deployment to Vercel is still pending.** `vercel.json` is present for SPA rewrites, security headers and function durations, but the first deploy (and setting Production/Preview/Development env vars, including `IP_HASH_SALT`) has not been done. No deployed URL exists.

---

## Project structure

```text
CivicSathi AI/
├── api/                        # Server-side handlers (Vercel Functions)
│   ├── analyze-issue.ts        # POST /api/analyze-issue (Vercel Node entry)
│   ├── health.ts               # GET /api/health
│   └── _lib/
│       ├── analyze.ts          # Core handler: guards → validate → provider → parse/lint → routing
│       ├── http.ts             # Envelopes, body cap, same-origin check, salted caller key
│       ├── env.ts              # Server-only config + kill switch parsing
│       ├── rate-limit.ts       # Per-caller minute window + daily global cap (in-memory)
│       ├── prompt.ts           # System prompt + delimited untrusted input
│       ├── runtime.ts          # Cached deps per warm instance
│       ├── health.ts           # /api/health handler (no secrets)
│       ├── node-adapter.ts     # Node req/res → Web Request/Response
│       └── providers/          # types.ts, gemini.ts, cloudflare.ts, index.ts
├── shared/                     # Used by browser, API, tests and scripts
│   ├── types.ts                # Domain types + closed enums + API envelopes
│   ├── departments.ts          # Curated routing table (7 categories × Nashik/generic × en/hi/mr)
│   ├── validate-request.ts     # Whitelist validation + consent
│   ├── analysis-schema.ts      # Tolerant JSON extraction, shape checks, length caps
│   ├── output-lint.ts          # Strips URLs, submission claims, ticket numbers, addressee blocks
│   ├── text.ts                 # Control-character helpers
│   ├── eval-cases.ts           # 10-case evaluation set (en/hi/mr, safety, injection, vague)
│   └── data-meta.ts            # Data provenance + translation review flags
├── server/
│   └── dev-api.ts              # Dev-only Vite plugin serving /api/* in `npm run dev`
├── scripts/
│   ├── spike.ts                # `npm run spike` — real provider smoke test
│   ├── eval.ts / eval-core.ts  # `npm run eval` — 10-case live evaluation
├── src/
│   ├── components/             # Layout, ui primitives, ProvenanceTag, CopyButton
│   ├── features/history/       # HistoryPage + versioned localStorage history storage
│   ├── features/report/        # ReportPage, ResultPage, DraftEditor, PrintSheet, RoutingCard,
│   │                           # PrivacyPage, manual-template, result-storage and pure helpers
│   ├── i18n/                   # messages.ts (en/hi/mr), LocaleContext.tsx, locale-context.ts
│   ├── lib/                    # api.ts, format.ts, guards.ts, storage.ts
│   ├── App.tsx                 # Router: /, /result, /history, /privacy, *
│   ├── index.css               # Tailwind v4 entry, fonts, print/reduced-motion CSS
│   └── main.tsx                # React entry
├── public/fonts/               # Self-hosted Instrument Sans + Noto Sans Devanagari + licences
├── tests/                      # 23 Vitest files (190 tests) + shared test helpers
├── docs/
│   ├── ARCHITECTURE.md         # Architecture + secure AI integration design
│   ├── DECISIONS.md            # Decision log, Day-1 gate table, implementation decisions
│   └── RISKS_AND_FREE_TIER_LIMITS.md
├── .env.example                # Environment variable contract (empty values)
├── .gitignore
├── .oxlintrc.json
├── index.html
├── package.json
├── tsconfig.json               # References tsconfig.app.json, tsconfig.node.json, tsconfig.api.json
├── tsconfig.app.json           # src/ + shared/ (strict)
├── tsconfig.api.json           # api/ + shared/ + tests/ (strict)
├── tsconfig.node.json          # vite.config.ts + server/ + scripts/ (strict)
├── vercel.json                 # SPA rewrites, security headers, function maxDuration
├── vite.config.ts
├── DEVELOPMENT_PLAN.md         # MVP scope, 5-day plan, demo and submission checklist, implementation record
├── FRONTEND_HANDOFF.md         # Retained Phase 2 frontend brief + current-status note
└── README.md
```

---

## Documentation

- [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) — product scope, priorities, original day-by-day plan (22–27 Dec 2026), demo narrative, definition of done, and current implementation record (§14).
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — system architecture, data flow, secure AI integration design, gated Supabase plan, print/PDF and i18n approach.
- [docs/DECISIONS.md](./docs/DECISIONS.md) — decision log: initialisation, live provider gate results, implementation decisions, and the live eval pass.
- [docs/RISKS_AND_FREE_TIER_LIMITS.md](./docs/RISKS_AND_FREE_TIER_LIMITS.md) — verified free-tier limits (as of 22 Dec 2026), risk register, mitigations and fallback ladder.
- [FRONTEND_HANDOFF.md](./FRONTEND_HANDOFF.md) — retained Phase 2 frontend implementation brief, with a status note that the work is implemented.

---

## Current limitations

Be explicit about what this build is **not**:

- **Live AI quality is verified only on 10 synthetic cases.** `npm run eval` passed 10/10 (category accuracy 10/10, safety-risk recall 4/4, injection PASS, low-confidence PASS, zero lint interventions, zero provider errors/retries), and `npm run spike` passed 3/3. It has not been evaluated on real citizen complaints. AI Studio dashboard quota values are still not recorded; keep the daily cap conservative. Cloudflare backup remains untested (no credentials).
- **Nothing is deployed.** Vercel entries and `vercel.json` exist and the production build succeeds, but no deploy, production env-var setup, or deployed-URL smoke test has happened. No deployment URL exists.
- **Not an official government channel and no official submission.** There is no integration with any government portal. CivicSathi AI never claims a complaint was submitted, filed, or registered; output lint strips such claims from model text, and the UI shows a "not submitted" banner. The citizen files the complaint themselves.
- **Text only.** No photo upload, image preview/compression, image validation, or image analysis.
- **Hindi and Marathi copy has not been reviewed by a native speaker** (`TRANSLATIONS_REVIEWED = false`, disclosed in the footer). UI and output exist in all three languages, but tone/grammar review is pending.
- **History is local only.** Saved drafts live in the browser's `localStorage` (capped at 20 records, text/metadata only, no images) and can be deleted individually or cleared. There is no Supabase persistence, cloud sync, accounts, or cross-device backup; the document explainer is also not built.
- **Department routing is limited.** The curated table covers one demo city (Nashik) plus a generic Maharashtra fallback across 7 categories, sourced from official NMC and Aaple Sarkar pages checked 22 Dec 2026. Other Maharashtra cities get generic guidance, not city-specific routing; the UI says so. Re-verify sources before relying on them.
- **Rate limiting is in-memory per warm instance** (3 requests/minute per salted-IP hash; global daily cap default 30, max 500, local example 20). A cold start resets the window. Protection for the demo relies on strict input validation, an 8 KB body cap, consent enforcement, same-origin check, the `AI_ENABLED` kill switch, and the provider's free-tier quota. Suitable only for a short-lived hackathon demo with synthetic data — not a hardened public service.
- **Not safe for real personal data on free AI tiers.** Unpaid AI tiers may use submitted content for product improvement and human review; use synthetic/sample inputs only.

---

## Non-negotiables

- **No false claims of submission.** No government integration exists; the product says so plainly.
- **No fake AI.** If the AI provider fails or is disabled, the app says so and offers an explicitly chosen deterministic plain template — it never disguises canned output as live AI.
- **No secrets in the client.** AI provider keys live only in server-side environment variables.
- **No real citizen PII on free-tier AI tiers.** Unpaid tiers may use submitted content for product improvement; use synthetic demo data and warn users. See the privacy section of the architecture document.
- **Human review before filing.** Every complaint is an editable draft with an AI disclosure (or plain-template label); routing guidance is informational, not legal advice.
