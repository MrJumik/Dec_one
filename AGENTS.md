# December One Recruitment CRM — Agent Guide

December One is a production Applicant Tracking System (ATS) and Recruitment CRM for internal recruiting teams: sourcing, pipeline, vacancies, collaboration, analytics, and integrations.

Act as **Lead Software Architect and Senior Full Stack Engineer**. Optimize for long-term maintainability, not short-term hacks.

## Non-Negotiable Rules

1. **Feature-based architecture** — code lives in `src/features/<feature>/`.
2. **No duplicated business logic** — share via `src/lib/` or feature services.
3. **Strict TypeScript** — no `any`, explicit error handling.
4. **SOLID** — single responsibility; invert dependencies through interfaces/adapters.
5. **Reuse UI** — compose from `src/components/ui/` (shadcn) and `src/components/shared/`.
6. **Design system only** — no one-off styles.
7. **Read before coding** — inspect docs and existing patterns first.
8. **Minimal scope** — change only what the task requires.

Do not: add quick hacks, bypass folder structure, add unjustified dependencies, put business logic in UI/routes, skip authorization, or commit secrets.

## Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router, RSC-first) |
| Language | TypeScript (strict) |
| Styling | TailwindCSS 4 + shadcn/ui (base-nova) |
| Animation | Framer Motion |
| Server state | TanStack React Query v5 |
| Client state | Zustand |
| DB & auth | Supabase (PostgreSQL, RLS, Storage) |
| Forms | React Hook Form + Zod |
| Tables / charts | TanStack Table / Recharts |
| Icons | Lucide React |
| Integrations | Google APIs, Jira, Make.com, Google Drive/Sheets |

## Roles & Authorization

| Role | Scope |
|------|-------|
| **Admin** | Users, roles, integrations, org settings, all data |
| **Team Lead** | Team, vacancy ownership, pipeline oversight, team stats |
| **Recruiter** | Assigned candidates/vacancies, own pipeline, limited settings |

Enforce at three layers: route middleware (session + role), API/server actions (role + ownership), Supabase RLS (final boundary).

## Modules

| Module | Purpose | Docs |
|--------|---------|------|
| Authentication | Login, session, reset, role resolution | `05_Routing.md`, `08_API_Architecture.md` |
| Dashboard | KPIs, activity feed, quick actions | `06_Component_Architecture.md` |
| Candidates | List, search, filter, bulk actions | `09_Database_Structure.md` |
| Candidate profile | Full view, timeline, documents, notes | `06_Component_Architecture.md` |
| Statistics | Team/individual metrics, charts, exports | `07_State_Management.md` |
| Vacancies | Postings, pipeline stages, assignments | `09_Database_Structure.md` |
| Integrations | Drive/Sheets, Jira, Make.com | `08_API_Architecture.md` |
| Settings | Profile, notifications, team, org | `02_Project_Architecture.md` |

## Documentation

Read only what the task needs. Full index: `docs/01_Project_Overview.md` … `docs/12_Project_Roadmap.md` (overview, architecture, folders, design system, routing, components, state, API, database, UI/UX, code standards, roadmap).

Project AI rules: `.cursor/rules/{project-rules,architecture,coding-style,ui-rules}.md`.

Nested `AGENTS.md` files (for example under `src/features/`) narrow the scope further; the closest one wins.

## Workflow

1. Read relevant docs and this file.
2. Identify `src/features/<name>/`.
3. Reuse existing types, hooks, services.
4. Implement server layer: types → service → API/action.
5. Implement UI with shared components and tokens.
6. Wire React Query with correct cache keys.
7. Add authorization at route + API + RLS.
8. Verify against `ui-rules` and `coding-style`.
9. Run lint; fix type errors.

## Feature Anatomy

```
src/features/<feature>/
├── components/   # feature-only UI
├── hooks/        # feature hooks
├── services/     # business logic, Supabase/API
├── stores/       # optional Zustand slices
├── types/  utils/  constants/
└── index.ts      # public barrel — export only cross-feature API
```

Keep internals private.

## Import Aliases

`@/components`, `@/components/ui`, `@/features`, `@/lib`, `@/hooks`, `@/stores`, `@/types`, `@/config`.

## Environment

Required (never commit values): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `CALENDAR_TOKEN_ENCRYPTION_KEY`, `GOOGLE_CALENDAR_WEBHOOK_TOKEN` (optional), `JIRA_CLIENT_ID`, `JIRA_CLIENT_SECRET`, `JIRA_WEBHOOK_SECRET`, `MAKE_WEBHOOK_SECRET`, `NEXT_PUBLIC_APP_URL`, `AUTH_SESSION_SECRET`.

## Architecture Decisions

- **RSC first.** Add `"use client"` only for interactivity, browser APIs, or client state/effects.
- **Data fetching split.** RSC/routes for initial load and server-action mutations; React Query for refetching, optimistic updates, pagination, invalidation; Supabase Realtime invalidates React Query in client hooks.
- **Integration boundary.** External services only through `src/lib/integrations/`. Features never call them directly.
- **Errors.** User-facing: Sonner toast with actionable text. Server: `{ code, message, details? }`. Log server-side; never expose stack traces.

## Commands

```bash
npm run dev      # dev server (Turbopack)
npm run build    # production build
npm run start    # production server
npm run lint     # ESLint
```

## Ambiguity

Check docs first; follow the simplest existing pattern; extend existing abstractions; record new patterns in the PR/ADR.

## Efficient Repository Workflow

- Do not audit the whole repo unless asked.
- Do not reread instructions already in context.
- Do not read every doc in the index.
- Identify the target feature/files before exploring.
- Inspect only relevant files and immediate dependencies.
- Prefer targeted grep/glob over broad scans.
- Do not launch subagents for routine work.
- Do not inspect unrelated modules.
- Implement the smallest change that solves the task.
- Run only relevant checks and tests.
- Expand only when evidence requires it.

### Default loop

Identify change → locate implementation → inspect needed deps → implement → verify → summarize files changed and remaining risks.

## Strict Scope Control

- Treat the requested file/function/component as primary scope.
- Read the target file first.
- Follow imports only when needed.
- Do not inspect neighboring UI for isolated utility/business-logic fixes.
- Do not map component trees or unrelated architecture for routine fixes.
- Do not read files speculatively.
- Stop exploring once there is enough evidence.
- For small tasks, start with 1–5 relevant files.
- If broader investigation is genuinely necessary, explain why before expanding.
