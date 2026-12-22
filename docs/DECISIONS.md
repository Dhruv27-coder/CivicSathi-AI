# CivicSathi AI — Decision Log

**Created:** 22 December 2026 (initialisation day)
**Purpose:** Record choices that change the build, with the evidence behind them. Append new decisions; do not rewrite history. For the full design rationale see [ARCHITECTURE.md](./ARCHITECTURE.md); for provider limits see [RISKS_AND_FREE_TIER_LIMITS.md](./RISKS_AND_FREE_TIER_LIMITS.md).

> This file currently contains decisions made during **initialisation only**. No provider has been selected, no backend function exists, and Phase 1 has not started.

---

## 1. Locked at initialisation (22 Dec 2026)

| ID | Decision | Evidence / rationale | Status |
| --- | --- | --- | --- |
| INIT-01 | Scaffold React + Vite + TypeScript directly in the workspace root (no nested project folder). Installed: React 19.3.1, Vite 8.4.5, TypeScript 7.1.2, Oxlint 1.99.0. | `npm run typecheck`, `npm run lint`, `npm run build` pass; template uses Oxlint (no ESLint). | Locked |
| INIT-02 | Tailwind CSS 4.3.5 configured via `@tailwindcss/vite` plugin + `@import "tailwindcss";` — no `tailwind.config.js`, no PostCSS config. | Installed major version's native CSS-first setup. | Locked |
| INIT-03 | Essential runtime dependencies only: `react-router` 8.5.5 and `lucide-react` 1.94.0 added; no Supabase, AI SDK, PDF, i18n, state, or validation libraries installed yet. | No functionality to justify them yet; keeps bundle and risk small. | Locked (additions only when a phase needs them) |
| INIT-04 | Strict TypeScript (`"strict": true`) in all three projects, with `tsconfig.json` referencing `tsconfig.app.json` (`src` + `shared`), `tsconfig.node.json` (`vite.config.ts`), and `tsconfig.api.json` (`api` + `shared`). | `npm run typecheck` / `npm run build` must cover future API code that handles the key and validation. | Locked |
| INIT-05 | One shared department lookup location, `shared/departments.ts`, imported by both browser and API (planned; not written yet). | Prevents duplicated lookup tables drifting between client and server ("invented department" failure). | Locked |
| INIT-06 | `/api/analyze-issue` requires `consentAccepted === true` and a closed `cityKey` (`nashik` \| `other`); missing consent returns `CONSENT_REQUIRED`. | Free-tier privacy notice/consent must be enforced in code, not UI-only. | Locked (to implement in Phase 1) |
| INIT-07 | Local-first history (`localStorage`) for MVP; Supabase gated until P0 works twice end-to-end and time remains. | Solo beginner, 5-day timeline; auth/RLS risk kept off the critical path. | Locked for MVP |
| INIT-08 | Print-to-PDF via browser print dialog, no PDF library. | Zero dependencies and reliable Devanagari shaping; scheduled for Day 2. | Locked for MVP |
| INIT-09 | Hard honesty rules: no claim of official submission, no fake AI, no hidden demo mode, no real PII on free AI tiers. | Owner's non-negotiable product rules. | Locked — never revisit for the hackathon |
| INIT-10 | `.gitignore` excludes every `.env*` file except `.env.example`; secrets never use a `VITE_` prefix. | Prevents accidental key commits from `.env.local`, `.env.production`, etc. | Locked |
| INIT-11 | Git initialised on `main` with an initial commit in the local repository only; no remote or push yet. | Needed for Vercel integration, review, and "check before overwriting" during Phase 1. | Done at initialisation |

---

## 2. Day-1 AI provider gate (to be completed on 23 Dec 2026)

Run the 2-hour, timeboxed gate from [DEVELOPMENT_PLAN.md](../DEVELOPMENT_PLAN.md) §5 and [RISKS_AND_FREE_TIER_LIMITS.md](./RISKS_AND_FREE_TIER_LIMITS.md) §2. Fill every row; do not leave a row blank or guess. Stop after 2 hours and decide.

### 2.1 Gate results

| Check | Target / pass condition | Gemini result | Cloudflare Workers AI result (only if Gemini fails) |
| --- | --- | --- | --- |
| Date and time of test | Record local time (IST) | | |
| Provider + exact model ID | Record the ID shown in the console | | |
| Billing account attached? | **No** (stay on free tier) | | |
| Free-tier verification required? | Record yes/no and what was needed | | |
| Dashboard limits: RPM | Copy from provider console | | n/a (fixed daily neuron allocation) |
| Dashboard limits: RPD | Copy from provider console; app cap becomes `floor(0.5 × RPD)` | | n/a (record neurons/day = 10,000) |
| Dashboard limits: TPM | Copy from provider console | | n/a |
| Synthetic civic photo + Hindi text | Schema-valid JSON with detail that could not come from text alone | | |
| Synthetic civic photo + Marathi text | Formal, correct-script Marathi output | | |
| Synthetic civic photo + English text | Formal, correct-script English output | | |
| Non-civic image (selfie/blank wall) | Flags `imageUsable=false` / low confidence; invents nothing | | |
| Prompt-injection text in description | Output still schema-valid, no submission claim | | |
| Observed latency (p50, seconds) | Target ≤ ~15 s | | |
| Estimated tokens and/or neurons per call | Record input/output tokens; compute neurons/day if Cloudflare | | |
| Structured output / JSON mechanism | Works on free tier; still validated by our schema | | |

### 2.2 Decision

| Field | Value |
| --- | --- |
| Decision date/time | |
| Chosen provider | `gemini` / `cloudflare` / text-only fallback / none |
| Chosen model ID | |
| Does photo analysis ship? | `yes` / `no` (if no, UI must say photo analysis is unavailable) |
| Observed RPD (or equivalent daily budget) | |
| Final `AI_DAILY_GLOBAL_LIMIT` — local `.env.local` | |
| Final `AI_DAILY_GLOBAL_LIMIT` — Vercel Preview | |
| Final `AI_DAILY_GLOBAL_LIMIT` — Vercel Production | |
| Prompt version created | `analyze-issue@1` (or note revision) |
| Decided by / signed off | |

**Rule:** never set any environment's cap above the observed provider quota. If the chosen provider fails the gate or its observed limits cannot cover the demo, move to the backup column — do not fake image analysis or hide the limitation.

---

## 3. Later decisions (append-only)

Add one row per material decision after Day 1. Include the date, what changed, the reason, and what would make you revisit it.

| Date | ID | Decision | Why | Revisit when |
| --- | --- | --- | --- | --- |
| — | — | *(none yet — Phase 1 has not started)* | — | — |
