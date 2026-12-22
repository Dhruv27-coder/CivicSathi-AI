# CivicSathi AI

**CivicSathi AI** helps citizens understand civic problems, prepare formal complaints, organise supporting evidence, and identify the appropriate government department and reporting instructions — in **English, Hindi, or Marathi**.

Built for **ForgeHacks December 2026** · Track: **AI for Social Good** · Solo developer · Budget: **₹0** · Deadline: **27 December 2026**.

> **Project status: Initialisation complete (22 December 2026).**
> Only the toolchain, folder structure, placeholder screen, and documentation exist.
> No AI integration, backend functions, authentication, PDF export, or product screens have been built yet.
> The next phase starts only after owner approval (see [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md)).

> **Integrity rule (non-negotiable):** CivicSathi AI is a **complaint-preparation assistant**. It does **not** submit complaints and must **never** claim that a complaint was officially submitted, registered, or filed. Every generated complaint is clearly labelled as an **AI-assisted draft that the citizen reviews and files themselves**.

---

## Problem and product vision

Citizens often avoid reporting civic issues not because they do not care, but because they do not know **which department is responsible**, **how to write a formal complaint**, or **what evidence to attach** — especially when they are more comfortable in Hindi or Marathi than in English.

CivicSathi AI turns a photo and a short description of a civic problem into:

1. A plain-language analysis of the issue (with uncertainty clearly shown).
2. A structured, editable formal complaint draft in the citizen's chosen language.
3. A category-specific evidence checklist.
4. A suggested government department and reporting instructions, resolved from a **closed, curated lookup table** — never invented by the AI.
5. A print-ready complaint sheet that the citizen can save as a PDF and file themselves.

Full feature priorities and scope are in [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md).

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
| Hosting (planned) | Vercel Hobby | — |
| Database / auth / storage (planned) | Supabase Free | — |
| AI (to be locked on Day 1) | Free-tier multimodal API — candidate: Gemini Flash-class via Google AI Studio | — |

Tailwind CSS 4 is configured the v4 way: the `@tailwindcss/vite` plugin in `vite.config.ts` plus `@import "tailwindcss";` in `src/index.css`. There is no `tailwind.config.js` and no PostCSS config.

---

## Getting started

Requirements: Node.js 20.19+ or 22.12+ (built and verified on Node **26.15.1**), npm, Git.

```bash
npm install
npm run dev       # start the Vite dev server
npm run typecheck # TypeScript project build check (no emit) — checks src, shared, api and vite.config.ts
npm run lint      # Oxlint
npm run build     # typecheck + production build to dist/
npm run preview   # preview the production build
```

Copy `.env.example` to `.env.local` only when you have real values. **Never commit `.env.local`** — `.gitignore` excludes every `.env*` file except `.env.example`. No environment variables are required for the current initialisation state.

> **Secret rule:** Only non-secret, browser-safe values may use the `VITE_` prefix. Any AI API key is **server-only** and belongs in Vercel Functions environment variables — never in a `VITE_` variable, which Vite embeds into the public JavaScript bundle.

### Local API development (from Phase 1)

There are **no API functions yet** (only a placeholder under `api/_lib/` so `tsconfig.api.json` has an input file). Plain `npm run dev` serves the Vite frontend only; it does **not** serve `/api/*`. When the first Vercel Function is added in Phase 1, the first setup task is to pick one of the following, wire it, and replace this note with the exact commands:

- `npx vercel dev` — runs the Vite frontend and `/api/*` functions together (downloads the Vercel CLI via `npx` and requires Vercel login), **or**
- a Vite `server.proxy` entry that forwards `/api/*` to a locally running function process.

The Vercel CLI is not installed globally and nothing has been configured yet.

---

## Project structure

```text
CivicSathi AI/
├── api/                    # Vercel Functions (server-side AI proxy) — NOT built yet
│   └── _lib/
│       └── placeholder.ts  # Non-functional placeholder so tsconfig.api.json has an input
├── shared/                 # Code shared by browser and API (planned: departments.ts lookup table)
├── docs/
│   ├── ARCHITECTURE.md     # Proposed architecture + secure AI integration design
│   ├── DECISIONS.md        # Decision log (stub with Day-1 AI provider gate table)
│   └── RISKS_AND_FREE_TIER_LIMITS.md
├── src/
│   ├── app/                # App shell, router, providers (planned)
│   ├── assets/             # Fonts and static assets imported by the app (planned)
│   ├── components/         # Shared, reusable UI components (planned)
│   ├── features/           # Feature modules (reporting, analysis, drafting, checklist, ...)
│   ├── i18n/               # Typed en / hi / mr dictionaries (planned)
│   ├── lib/                # Framework-agnostic helpers (validation, env, http) (planned)
│   ├── services/           # Integration clients (AI proxy, Supabase, PDF) (planned)
│   ├── types/              # Shared domain types (planned)
│   ├── App.tsx             # Minimal placeholder screen (verifies React + Tailwind + Lucide)
│   ├── index.css           # Tailwind v4 entry
│   └── main.tsx            # React entry
├── .env.example            # Environment variable contract (empty values)
├── .gitignore
├── .oxlintrc.json
├── index.html
├── package.json
├── tsconfig.json           # References tsconfig.app.json, tsconfig.node.json, tsconfig.api.json
├── tsconfig.app.json       # src/ + shared/ (strict)
├── tsconfig.api.json       # api/ + shared/ (strict)
├── tsconfig.node.json      # vite.config.ts (strict)
├── vite.config.ts
├── DEVELOPMENT_PLAN.md     # MVP scope, 5-day plan, demo and submission checklist
└── README.md
```

Empty folders contain a `.gitkeep` so the structure survives version control. Feature folders will be added as each feature is built; nothing is pre-built.

---

## Documentation

- [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) — product scope, priorities, day-by-day plan (22–27 Dec 2026), demo narrative, definition of done.
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — proposed system architecture, data flow, secure AI integration design, Supabase plan, PDF and i18n approach.
- [docs/DECISIONS.md](./docs/DECISIONS.md) — decision log and the empty Day-1 AI provider gate table to fill during the spike.
- [docs/RISKS_AND_FREE_TIER_LIMITS.md](./docs/RISKS_AND_FREE_TIER_LIMITS.md) — verified free-tier limits (as of 22 Dec 2026), risk register, mitigations and fallback ladder.

---

## Current limitations (initialisation state)

Be explicit about what this build is **not** yet:

- **No product functionality exists yet.** Only the placeholder screen and project scaffolding are present. There is no reporting form, AI analysis, complaint editor, PDF export, history, or document explainer.
- **No backend or AI provider is wired.** `api/` contains only a non-functional placeholder file. No AI vendor has been selected; the Gemini/Cloudflare/OpenRouter comparison is a planning snapshot, not an integration.
- **No database or auth.** Supabase is planned and gated behind a working P0 flow; nothing is connected.
- **No official complaint submission.** CivicSathi AI has no integration with any government portal and never claims a complaint was submitted, filed, or registered.
- **The planned MVP `/api/*` endpoints are unauthenticated** in local-first mode. Protection would rely on strict input validation, size limits, best-effort rate caps, a server-side kill switch, and the provider's free-tier quota. That is suitable only for a short-lived hackathon demo with synthetic data — not a hardened public service.
- **Not safe for real personal data on free AI tiers.** Unpaid AI tiers may use submitted content for product improvement and human review; the hackathon demo is designed for synthetic/sample inputs only.
- **Department lookup is not populated yet.** The MVP plans one demo city (Nashik) plus generic guidance, with every entry sourced and dated. Nothing has been invented to fill the table.
- **Local history is device-only.** When built, MVP history will live in the browser's `localStorage` without images or cross-device sync.

---

## Non-negotiables

- **No false claims of submission.** No government integration exists; the product must say so plainly.
- **No fake AI.** If the AI provider fails or is disabled, the app says so and offers a deterministic blank/manual template — it never disguises canned output as live AI.
- **No secrets in the client.** AI provider keys live only in server-side environment variables.
- **No real citizen PII on free-tier AI tiers.** Unpaid tiers may use submitted content for product improvement; use synthetic demo data, warn users, and redact. See the privacy section of the architecture document.
- **Human review before filing.** Every complaint is an editable draft with an AI disclosure; routing guidance is informational, not legal advice.
