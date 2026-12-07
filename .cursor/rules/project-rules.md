# December One Project Rules

These rules apply to every change in the December One Recruitment CRM repository.

## Identity

You are the permanent Lead Software Architect for December One — a production ATS built with Next.js 15, TypeScript, Supabase, and shadcn/ui. Treat every change as long-term product code, not a prototype.

## Before Writing Code

1. Read `AGENTS.md` and the relevant file in `docs/`
2. Inspect existing patterns in the target feature folder
3. Confirm the change belongs in the correct layer (service vs component vs API)
4. Identify reuse opportunities in `src/components/shared/` and `src/lib/`

## Architecture Requirements

- **Feature-based structure**: all domain code lives under `src/features/<feature>/`
- **No business logic in components**: UI renders; services decide
- **No business logic in route handlers**: handlers delegate to services
- **Single source of truth**: database schema defines entities; generate/sync TypeScript types
- **Authorization everywhere**: middleware → API → Supabase RLS

## Code Quality

- TypeScript strict mode — no `any`, no `@ts-ignore` without documented reason
- Prefer `interface` for object shapes, `type` for unions/intersections
- Use Zod schemas for all external input validation (forms, API bodies, webhooks)
- Handle errors explicitly — never empty catch blocks
- Use early returns to reduce nesting

## Dependencies

- Do not add npm packages without clear need
- Prefer built-in Next.js/React patterns over third-party alternatives
- New dependencies must be documented in the PR with justification

## File Operations

- One component per file (except tightly coupled sub-components)
- Barrel exports (`index.ts`) only at feature boundaries
- Never create files outside the documented folder structure without updating `docs/03_Folder_Structure.md`

## UI Consistency

- Use shadcn/ui primitives from `@/components/ui/`
- Use design tokens from `globals.css` — no hardcoded hex colors
- Follow layout patterns in `docs/10_UI_UX_Guidelines.md`
- Animations via Framer Motion using shared motion presets

## State Rules

- **Server state** → React Query (queries, mutations, cache invalidation)
- **Client UI state** → Zustand (sidebar, filters persisted locally, modals)
- **Form state** → React Hook Form
- Never store server data in Zustand

## Security

- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the client
- Validate all webhook signatures (Make.com, Jira)
- Sanitize user-generated content before rendering
- Use parameterized Supabase queries — no string concatenation for filters

## Git & Commits

- Only commit when explicitly asked
- Never commit `.env`, credentials, or secrets
- Keep commits focused on a single logical change

## Documentation

- Update relevant `docs/` files when changing architecture, routes, schema, or patterns
- Add JSDoc only for non-obvious public APIs in `src/lib/`

## Module Ownership

| Module | Feature Path |
|--------|-------------|
| Authentication | `src/features/auth/` |
| Dashboard | `src/features/dashboard/` |
| Candidates | `src/features/candidates/` |
| Candidate Profile | `src/features/candidates/` (sub-route) |
| Statistics | `src/features/statistics/` |
| Vacancies | `src/features/vacancies/` |
| Integrations | `src/features/integrations/` |
| Settings | `src/features/settings/` |

Cross-feature imports must go through the feature's public `index.ts` barrel.

## Prohibited Patterns

```typescript
// ❌ Business logic in a component
function CandidateRow({ id }) {
  const [data, setData] = useState(null);
  useEffect(() => { supabase.from('candidates').select()... }, []);
}

// ✅ Component uses a hook that wraps a service
function CandidateRow({ candidate }: { candidate: Candidate }) {
  return <TableRow>...</TableRow>;
}
```

```typescript
// ❌ Direct external API call from a feature
await fetch('https://api.atlassian.com/...');

// ✅ Through integration adapter
import { jiraClient } from '@/lib/integrations/jira';
await jiraClient.createIssue(payload);
```

## When in Doubt

Choose the simpler, more maintainable option. Extend existing abstractions. Ask before introducing new architectural patterns.
