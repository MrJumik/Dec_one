# Architecture Rules

Structural rules for the December One codebase. Full details in `docs/02_Project_Architecture.md`.

## Layer Model

```
┌─────────────────────────────────────────────┐
│  Presentation (app/, components/)             │
│  RSC pages, client components, layouts      │
├─────────────────────────────────────────────┤
│  Feature Layer (features/)                  │
│  hooks, feature components, stores          │
├─────────────────────────────────────────────┤
│  Application Services (features/*/services/)│
│  business rules, orchestration              │
├─────────────────────────────────────────────┤
│  Infrastructure (lib/)                      │
│  Supabase client, integrations, utils       │
├─────────────────────────────────────────────┤
│  Data (Supabase PostgreSQL + Storage)       │
│  RLS-enforced persistence                   │
└─────────────────────────────────────────────┘
```

**Dependency rule**: upper layers depend on lower layers. Never import upward (lib must not import from features).

## Feature Module Structure

```
src/features/candidates/
├── components/
│   ├── candidate-list.tsx
│   ├── candidate-filters.tsx
│   └── candidate-profile-header.tsx
├── hooks/
│   ├── use-candidates.ts
│   └── use-candidate-mutations.ts
├── services/
│   ├── candidate.service.ts
│   └── candidate-notes.service.ts
├── types/
│   └── candidate.types.ts
├── constants/
│   └── pipeline-stages.ts
└── index.ts
```

### Service Layer Contract

Services are pure async functions or classes with no React dependencies:

```typescript
// features/candidates/services/candidate.service.ts
export async function getCandidates(
  supabase: SupabaseClient,
  filters: CandidateFilters
): Promise<PaginatedResult<Candidate>> {
  // query building, business validation, mapping
}
```

Services accept a Supabase client (server or browser) as a parameter for testability.

### Hook Layer Contract

Hooks bridge services to React Query and components:

```typescript
// features/candidates/hooks/use-candidates.ts
export function useCandidates(filters: CandidateFilters) {
  return useQuery({
    queryKey: candidateKeys.list(filters),
    queryFn: () => candidateService.getCandidates(supabase, filters),
  });
}
```

## App Router Organization

```
src/app/
├── (auth)/                    # Public auth routes
│   ├── login/
│   ├── forgot-password/
│   └── layout.tsx
├── (dashboard)/               # Protected app shell
│   ├── dashboard/
│   ├── candidates/
│   │   ├── page.tsx           # List
│   │   └── [id]/page.tsx      # Profile
│   ├── vacancies/
│   ├── statistics/
│   ├── integrations/
│   ├── settings/
│   └── layout.tsx             # Sidebar + header shell
├── api/                       # Route handlers (webhooks, OAuth callbacks)
│   ├── webhooks/
│   └── integrations/
├── layout.tsx                 # Root providers
└── middleware.ts              # Auth + role guards
```

Pages are thin — they compose feature components and pass route params.

## Server vs Client Boundary

| Use Server Component | Use Client Component |
|---------------------|---------------------|
| Data fetching (initial) | Interactive forms |
| Static layout sections | Tables with sorting/filtering |
| SEO metadata | Modals, dropdowns, tooltips |
| Authorization checks (read) | Framer Motion animations |
| | React Query hooks |
| | Zustand subscriptions |

Mark client files with `"use client"` at the top. Keep client boundaries as low in the tree as possible.

## Data Flow Patterns

### Read Path
```
Page (RSC) → prefetch via service → dehydrate React Query
     ↓
Client component → useQuery (cache hit) → render
```

### Write Path
```
Client form → useMutation → Server Action OR API route
     ↓
Service validates → Supabase insert/update
     ↓
invalidateQueries → UI updates
```

### Realtime Path
```
Supabase channel subscription (hook)
     ↓
on event → queryClient.invalidateQueries
```

## Integration Adapter Pattern

All external APIs live in `src/lib/integrations/`:

```
src/lib/integrations/
├── google/
│   ├── drive.client.ts
│   ├── sheets.client.ts
│   └── oauth.ts
├── jira/
│   ├── client.ts
│   └── types.ts
├── make/
│   └── webhook.handler.ts
└── index.ts
```

Each adapter:
- Handles authentication/token refresh internally
- Exposes typed methods (no raw HTTP in features)
- Maps external shapes to internal domain types
- Throws domain-specific errors (`IntegrationError`)

## Authorization Architecture

```typescript
// middleware.ts — route-level
if (!session) redirect('/login');
if (!hasRole(session, requiredRoles)) redirect('/unauthorized');

// service layer — resource-level
assertCanAccessCandidate(user, candidate);

// Supabase RLS — data-level (final enforcement)
CREATE POLICY "recruiters_read_assigned" ON candidates
  FOR SELECT USING (assigned_recruiter_id = auth.uid());
```

Never rely on UI hiding alone — always enforce server-side.

## Shared vs Feature Components

| Location | Purpose | Example |
|----------|---------|---------|
| `components/ui/` | shadcn primitives, unstyled logic | Button, Dialog |
| `components/shared/` | Reusable across 2+ features | DataTable, PageHeader, EmptyState |
| `components/layout/` | App shell | Sidebar, TopNav, AppLayout |
| `features/*/components/` | Domain-specific, single feature | CandidatePipelineBoard |

Before creating a shared component, confirm it is used (or will be used) by multiple features.

## Type System

```
src/types/
├── database.types.ts    # Generated from Supabase
├── common.types.ts      # PaginatedResult, ApiResponse, etc.
└── auth.types.ts        # User, Role, Session

src/features/*/types/
└── *.types.ts           # Feature domain types extending DB types
```

Generate DB types: `npx supabase gen types typescript --project-id <id> > src/types/database.types.ts`

## Error Types

```typescript
// lib/errors.ts
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 400
  ) { super(message); }
}

export class NotFoundError extends AppError { ... }
export class ForbiddenError extends AppError { ... }
export class ValidationError extends AppError { ... }
```

Services throw domain errors. Route handlers map them to HTTP responses.

## Testing Strategy (when implemented)

| Layer | Test Type |
|-------|-----------|
| Services | Unit tests with mocked Supabase |
| Hooks | React Testing Library + MSW |
| Components | RTL snapshot + interaction |
| API routes | Integration tests |
| E2E | Playwright for critical flows |

## Anti-Patterns

- **God components** — split when a file exceeds ~200 lines of JSX
- **Prop drilling** — use composition or context scoped to a feature
- **Global event buses** — use React Query invalidation or Zustand
- **Duplicated query keys** — centralize in `features/*/constants/query-keys.ts`
- **Fat middleware** — keep middleware to auth/routing; business rules in services
