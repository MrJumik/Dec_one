# 02 — Project Architecture

## Architectural Overview

December One follows a **feature-based layered architecture** on top of Next.js 15 App Router. The system separates concerns into distinct layers with strict dependency rules, enabling independent feature development, testability, and long-term scalability.

```
┌──────────────────────────────────────────────────────────────┐
│                    CLIENT (Browser)                           │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────┐   │
│  │ RSC Pages   │  │ Client Comps │  │ React Query Cache │   │
│  └──────┬──────┘  └──────┬───────┘  └────────┬──────────┘   │
└─────────┼────────────────┼───────────────────┼───────────────┘
          │                │                   │
┌─────────┼────────────────┼───────────────────┼───────────────┐
│         ▼                ▼                   ▼    SERVER     │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Next.js App Router                      │   │
│  │  middleware.ts │ Route Handlers │ Server Actions     │   │
│  └────────────────────────┬────────────────────────────┘   │
│                           │                                  │
│  ┌────────────────────────▼────────────────────────────┐   │
│  │              Feature Services Layer                   │   │
│  │  auth │ candidates │ vacancies │ statistics │ ...   │   │
│  └────────────────────────┬────────────────────────────┘   │
│                           │                                  │
│  ┌────────────────────────▼────────────────────────────┐   │
│  │              Infrastructure Layer (lib/)              │   │
│  │  supabase │ integrations │ errors │ utils │ config  │   │
│  └────────┬───────────────────────┬────────────────────┘   │
│           │                       │                           │
│  ┌────────▼────────┐    ┌────────▼────────┐                 │
│  │ Supabase         │    │ External APIs    │                 │
│  │ PostgreSQL + RLS │    │ Google, Jira,    │                 │
│  │ Auth + Storage   │    │ Make.com         │                 │
│  └─────────────────┘    └─────────────────┘                 │
└──────────────────────────────────────────────────────────────┘
```

## Core Architectural Principles

### 1. Feature-Based Modules

Each business domain is a self-contained feature module under `src/features/`. Features own their components, hooks, services, types, and constants. Cross-feature communication happens through public barrel exports or shared lib utilities — never through deep internal imports.

### 2. Server Components First

React Server Components (RSC) are the default rendering strategy. Server Components fetch data at request time without shipping JavaScript to the client. Client Components (`"use client"`) are used only where browser interactivity is required.

Benefits:
- Reduced client bundle size
- Direct database access without API round-trips
- Better SEO and initial page load

### 3. Defense in Depth Authorization

Authorization is enforced at three independent layers:

```
Request → Middleware (session + role)
       → Server Action / API Route (resource ownership)
       → Supabase RLS (row-level data access)
```

No single layer is trusted alone. Even if middleware is bypassed, RLS prevents unauthorized data access.

### 4. Adapter Pattern for Integrations

External services (Google, Jira, Make.com) are accessed exclusively through adapter modules in `src/lib/integrations/`. Features interact with typed domain methods, not raw HTTP endpoints. This isolates external API changes and simplifies testing.

### 5. Unidirectional Data Flow

```
User Action → Mutation (React Query / Server Action)
           → Service (validation + business rules)
           → Supabase (persistence)
           → Cache Invalidation
           → UI Re-render
```

No bidirectional binding. No manual state synchronization between server and client.

## Layer Responsibilities

### Presentation Layer

**Location**: `src/app/`, `src/components/`

| Responsibility | Detail |
|---------------|--------|
| Route definitions | App Router pages and layouts |
| UI rendering | Server and client components |
| User interaction | Event handlers, form submissions |
| Layout composition | App shell, page structure |

Pages are thin orchestrators — they import feature components and pass route parameters. No business logic.

### Feature Layer

**Location**: `src/features/<feature>/`

| Responsibility | Detail |
|---------------|--------|
| Domain UI | Feature-specific components |
| React hooks | Query/mutation hooks wrapping services |
| Client state | Feature-scoped Zustand stores |
| Domain types | Feature-specific TypeScript interfaces |

Features are the primary unit of development. A developer working on "Candidates" should spend 90% of their time inside `src/features/candidates/`.

### Application Service Layer

**Location**: `src/features/<feature>/services/`

| Responsibility | Detail |
|---------------|--------|
| Business rules | Validation, calculations, state transitions |
| Data orchestration | Multi-table operations, transaction logic |
| Domain mapping | DB row → domain entity transformation |
| Authorization checks | Resource-level permission validation |

Services are framework-agnostic TypeScript. They accept a Supabase client as a parameter and return typed domain objects. No React imports.

### Infrastructure Layer

**Location**: `src/lib/`

| Module | Purpose |
|--------|---------|
| `lib/supabase/` | Server and browser Supabase client factories |
| `lib/integrations/` | External API adapters (Google, Jira, Make.com) |
| `lib/errors/` | Domain error classes |
| `lib/utils/` | Pure utility functions (cn, formatters) |
| `lib/validations/` | Shared Zod schemas |
| `lib/motion/` | Framer Motion presets |
| `lib/constants/` | App-wide constants |

### Data Layer

**Location**: Supabase (managed PostgreSQL)

| Capability | Usage |
|-----------|-------|
| Tables | Relational data with foreign keys |
| RLS Policies | Row-level authorization |
| Functions | Complex queries, triggers |
| Realtime | Live updates on table changes |
| Storage | Document/resume file storage |
| Auth | User authentication and sessions |

## Data Flow Patterns

### Pattern 1: Server-Rendered Page with Client Hydration

Used for: list pages, detail pages with interactive elements.

```
1. RSC Page fetches initial data via service (server Supabase client)
2. Data passed as props or dehydrated into React Query cache
3. Client components hydrate with cached data
4. User interactions trigger client-side refetches via React Query
```

### Pattern 2: Client-Driven Data

Used for: highly interactive views (filtering, sorting, real-time updates).

```
1. RSC Page renders shell with loading skeleton
2. Client component mounts useQuery hook
3. React Query fetches from API route or direct Supabase client
4. Pagination/filter changes update query key → automatic refetch
```

### Pattern 3: Server Actions for Mutations

Used for: form submissions, simple CRUD operations.

```
1. Client form calls server action
2. Server action validates input (Zod)
3. Server action calls service with server Supabase client
4. Service performs business logic + DB operation
5. Server action returns result or error
6. Client invalidates React Query cache
```

### Pattern 4: Webhook Processing

Used for: Make.com automations, Jira callbacks.

```
1. External service POSTs to /api/webhooks/*
2. Route handler validates signature
3. Handler parses payload, calls appropriate service
4. Service updates database
5. Handler returns 200 OK
6. Supabase Realtime triggers client cache invalidation
```

## Authentication Architecture

```
┌──────────┐     ┌──────────────┐     ┌──────────────┐
│  Login   │────▶│ Supabase Auth│────▶│  JWT Session │
│  Form    │     │ signIn()     │     │  (cookie)    │
└──────────┘     └──────────────┘     └──────┬───────┘
                                              │
                    ┌─────────────────────────▼──────────┐
                    │         middleware.ts               │
                    │  1. Read session from cookie       │
                    │  2. Resolve user role from profiles │
                    │  3. Check route permission map     │
                    │  4. Redirect or continue           │
                    └─────────────────────────────────────┘
```

### Session Management

- Supabase Auth handles JWT creation and refresh
- Session stored in HTTP-only cookie via `@supabase/ssr`
- Middleware runs on every matched request to validate session
- Role stored in `profiles` table, joined on session resolution

### Role Resolution

```typescript
interface SessionUser {
  id: string;
  email: string;
  role: 'admin' | 'team_lead' | 'recruiter';
  teamId: string | null;
  fullName: string;
  avatarUrl: string | null;
}
```

## Integration Architecture

```
┌─────────────────────────────────────────────────────┐
│                  Feature Layer                       │
│  integrations feature UI (connect, status, config)  │
└───────────────────────┬─────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────┐
│            lib/integrations/                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐           │
│  │  Google  │  │   Jira   │  │   Make   │           │
│  │  Adapter │  │  Adapter │  │  Adapter │           │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘           │
└───────┼──────────────┼──────────────┼────────────────┘
        │              │              │
   ┌────▼────┐   ┌────▼────┐   ┌────▼────┐
   │ Google  │   │  Jira   │   │ Make.com│
   │ APIs    │   │  REST   │   │ Webhooks│
   └─────────┘   └─────────┘   └─────────┘
```

### OAuth Flow (Google)

```
1. User clicks "Connect Google" in Settings → Integrations
2. Redirect to /api/integrations/google/authorize
3. Route handler redirects to Google OAuth consent screen
4. Google redirects back to /api/integrations/google/callback
5. Callback handler exchanges code for tokens
6. Tokens encrypted and stored in integration_credentials table
7. Redirect to Settings with success toast
```

Token refresh is handled transparently by the Google adapter before each API call.

## Realtime Architecture

Supabase Realtime subscriptions are managed in feature hooks:

```typescript
function useCandidateRealtime(candidateId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel(`candidate:${candidateId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'candidates',
        filter: `id=eq.${candidateId}`,
      }, () => {
        queryClient.invalidateQueries({
          queryKey: candidateKeys.detail(candidateId),
        });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [candidateId, queryClient]);
}
```

Realtime is used for:
- Candidate stage changes (team visibility)
- New activity entries on profiles
- Vacancy status changes

Not used for: statistics (computed on demand), settings (rarely changes).

## Error Handling Strategy

```
Service throws AppError
       │
       ▼
Server Action / API Route catches
       │
       ├── AppError → mapped HTTP status + structured JSON
       ├── ZodError → 400 with field errors
       └── Unknown → 500, logged, generic message to client
       │
       ▼
Client mutation onError → toast notification
```

### Error Response Shape

```typescript
interface ApiErrorResponse {
  error: {
    code: string;        // 'CANDIDATE_NOT_FOUND', 'FORBIDDEN', etc.
    message: string;     // Human-readable message
    details?: unknown;   // Field errors, additional context
  };
}
```

## Caching Strategy

| Data Type | staleTime | gcTime | Invalidation Trigger |
|-----------|-----------|--------|---------------------|
| Candidate list | 30s | 5min | Create/update/delete candidate |
| Candidate detail | 60s | 10min | Any mutation on that candidate |
| Vacancy list | 60s | 5min | Vacancy CRUD |
| Dashboard stats | 5min | 15min | Manual refresh, stage changes |
| User profile | 10min | 30min | Profile update |
| Integration status | 5min | 10min | Connect/disconnect |

## Deployment Architecture

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   Vercel    │────▶│   Next.js    │────▶│   Supabase   │
│   (CDN +    │     │   Server     │     │   (DB + Auth │
│   Edge)     │     │   Functions  │     │   + Storage) │
└─────────────┘     └──────────────┘     └──────────────┘
                           │
                    ┌──────▼───────┐
                    │  External    │
                    │  APIs        │
                    └──────────────┘
```

- **Vercel**: Frontend hosting, edge middleware, serverless functions
- **Supabase**: Database, auth, storage, realtime
- **Environment**: Production + staging (separate Supabase projects)

## Related Documents

- Folder structure: [03_Folder_Structure.md](./03_Folder_Structure.md)
- State management: [07_State_Management.md](./07_State_Management.md)
- API architecture: [08_API_Architecture.md](./08_API_Architecture.md)
- Database: [09_Database_Structure.md](./09_Database_Structure.md)
