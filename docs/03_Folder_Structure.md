# 03 — Folder Structure

## Root Directory

```
december-one-recruitment-crm/
├── .cursor/
│   └── rules/                  # AI agent rules (project, architecture, coding, ui)
├── docs/                       # Project documentation (this folder)
├── public/                     # Static assets (icons, images)
├── src/                        # Application source code
├── supabase/                   # Supabase migrations, seed, config
├── AGENTS.md                   # AI agent entry point
├── components.json             # shadcn/ui configuration
├── eslint.config.mjs           # ESLint configuration
├── next.config.ts              # Next.js configuration
├── package.json
├── postcss.config.mjs          # PostCSS / Tailwind
├── tsconfig.json               # TypeScript configuration
└── .env.local                  # Environment variables (git-ignored)
```

## Source Directory (`src/`)

```
src/
├── app/                        # Next.js App Router
├── components/                 # Shared UI components
├── features/                   # Feature modules (primary code organization)
├── hooks/                      # Global/shared React hooks
├── lib/                        # Infrastructure and utilities
├── stores/                     # Global Zustand stores
├── types/                      # Global TypeScript types
├── config/                     # App configuration constants
└── middleware.ts               # Next.js middleware (auth guards)
```

## App Router (`src/app/`)

```
src/app/
├── (auth)/                     # Route group: public authentication pages
│   ├── login/
│   │   └── page.tsx
│   ├── forgot-password/
│   │   └── page.tsx
│   ├── reset-password/
│   │   └── page.tsx
│   └── layout.tsx              # Centered auth layout (no sidebar)
│
├── (dashboard)/                # Route group: protected application
│   ├── dashboard/
│   │   └── page.tsx
│   ├── candidates/
│   │   ├── page.tsx            # Candidate list
│   │   └── [id]/
│   │       └── page.tsx        # Candidate profile
│   ├── vacancies/
│   │   ├── page.tsx            # Vacancy list
│   │   └── [id]/
│   │       └── page.tsx        # Vacancy detail
│   ├── statistics/
│   │   └── page.tsx
│   ├── integrations/
│   │   └── page.tsx
│   ├── settings/
│   │   ├── page.tsx            # Profile settings
│   │   ├── team/
│   │   │   └── page.tsx        # Team management (Admin/Team Lead)
│   │   └── organization/
│   │       └── page.tsx        # Org settings (Admin only)
│   └── layout.tsx              # App shell: sidebar + top bar
│
├── api/                        # Route handlers (API endpoints)
│   ├── webhooks/
│   │   ├── make/
│   │   │   └── route.ts
│   │   └── jira/
│   │       └── route.ts
│   ├── integrations/
│   │   ├── google/
│   │   │   ├── authorize/
│   │   │   │   └── route.ts
│   │   │   └── callback/
│   │   │       └── route.ts
│   │   └── jira/
│   │       ├── authorize/
│   │       │   └── route.ts
│   │       └── callback/
│   │           └── route.ts
│   └── export/
│       └── sheets/
│           └── route.ts
│
├── layout.tsx                  # Root layout (providers, fonts, metadata)
├── globals.css                 # Global styles and design tokens
├── page.tsx                    # Root redirect → /dashboard or /login
└── not-found.tsx               # 404 page
```

### Route Group Conventions

- `(auth)` — Public routes, no authentication required, minimal layout
- `(dashboard)` — Protected routes, requires valid session, full app shell layout
- Parentheses denote route groups that don't affect the URL path

## Components (`src/components/`)

```
src/components/
├── ui/                         # shadcn/ui primitives (DO NOT edit logic heavily)
│   ├── avatar.tsx
│   ├── badge.tsx
│   ├── button.tsx
│   ├── card.tsx
│   ├── dialog.tsx
│   ├── dropdown-menu.tsx
│   ├── input.tsx
│   ├── select.tsx
│   ├── sheet.tsx
│   ├── sonner.tsx
│   ├── table.tsx
│   ├── tabs.tsx
│   └── tooltip.tsx
│
├── layout/                     # App shell components
│   ├── app-sidebar.tsx
│   ├── app-topbar.tsx
│   ├── app-layout.tsx
│   ├── nav-items.tsx
│   └── user-menu.tsx
│
├── shared/                     # Reusable cross-feature components
│   ├── page-header.tsx
│   ├── empty-state.tsx
│   ├── error-state.tsx
│   ├── data-table/
│   │   ├── data-table.tsx
│   │   ├── data-table-pagination.tsx
│   │   ├── data-table-toolbar.tsx
│   │   └── data-table-column-header.tsx
│   ├── loading-skeleton/
│   │   ├── table-skeleton.tsx
│   │   ├── card-skeleton.tsx
│   │   └── profile-skeleton.tsx
│   ├── confirm-dialog.tsx
│   ├── status-badge.tsx
│   └── date-range-picker.tsx
│
└── providers/                  # React context providers
    ├── query-provider.tsx
    ├── theme-provider.tsx
    └── auth-provider.tsx
```

### Component Tier Rules

| Tier | Location | Editable | Example |
|------|----------|----------|---------|
| Primitives | `ui/` | Customizable via variants | Button, Dialog |
| Shared | `shared/` | Fully owned | DataTable, PageHeader |
| Layout | `layout/` | Fully owned | AppSidebar |
| Feature | `features/*/components/` | Feature team owns | CandidateList |

## Feature Modules (`src/features/`)

Each feature follows an identical internal structure:

```
src/features/<feature-name>/
├── components/                 # Feature-specific UI components
├── hooks/                      # Feature-specific React hooks
├── services/                   # Business logic and data access
├── stores/                     # Feature-specific Zustand stores (if needed)
├── types/                      # Feature-specific TypeScript types
├── constants/                  # Enums, labels, query keys, config
├── utils/                      # Feature-specific pure helpers
└── index.ts                    # Public barrel export
```

### Feature: Auth

```
src/features/auth/
├── components/
│   ├── login-form.tsx
│   ├── forgot-password-form.tsx
│   └── reset-password-form.tsx
├── hooks/
│   └── use-auth.ts
├── services/
│   └── auth.service.ts
├── types/
│   └── auth.types.ts
└── index.ts
```

### Feature: Dashboard

```
src/features/dashboard/
├── components/
│   ├── recruiter-dashboard.tsx
│   ├── team-lead-dashboard.tsx
│   ├── admin-dashboard.tsx
│   ├── kpi-card.tsx
│   ├── activity-feed.tsx
│   └── pipeline-summary.tsx
├── hooks/
│   └── use-dashboard-data.ts
├── services/
│   └── dashboard.service.ts
├── types/
│   └── dashboard.types.ts
└── index.ts
```

### Feature: Candidates

```
src/features/candidates/
├── components/
│   ├── candidate-list.tsx
│   ├── candidate-filters.tsx
│   ├── candidate-table.tsx
│   ├── candidate-form.tsx
│   ├── candidate-profile/
│   │   ├── profile-header.tsx
│   │   ├── profile-overview.tsx
│   │   ├── profile-timeline.tsx
│   │   ├── profile-documents.tsx
│   │   └── profile-notes.tsx
│   ├── pipeline-stage-select.tsx
│   └── bulk-actions-bar.tsx
├── hooks/
│   ├── use-candidates.ts
│   ├── use-candidate.ts
│   ├── use-candidate-mutations.ts
│   └── use-candidate-realtime.ts
├── services/
│   ├── candidate.service.ts
│   ├── candidate-notes.service.ts
│   └── candidate-activity.service.ts
├── types/
│   └── candidate.types.ts
├── constants/
│   ├── pipeline-stages.ts
│   └── query-keys.ts
└── index.ts
```

### Feature: Vacancies

```
src/features/vacancies/
├── components/
│   ├── vacancy-list.tsx
│   ├── vacancy-form.tsx
│   ├── vacancy-detail.tsx
│   ├── vacancy-status-badge.tsx
│   └── assign-recruiter-dialog.tsx
├── hooks/
│   ├── use-vacancies.ts
│   └── use-vacancy-mutations.ts
├── services/
│   └── vacancy.service.ts
├── types/
│   └── vacancy.types.ts
├── constants/
│   └── query-keys.ts
└── index.ts
```

### Feature: Statistics

```
src/features/statistics/
├── components/
│   ├── statistics-page.tsx
│   ├── pipeline-funnel-chart.tsx
│   ├── recruiter-performance-table.tsx
│   ├── time-to-hire-chart.tsx
│   ├── conversion-rate-chart.tsx
│   └── date-range-filter.tsx
├── hooks/
│   └── use-statistics.ts
├── services/
│   └── statistics.service.ts
├── types/
│   └── statistics.types.ts
└── index.ts
```

### Feature: Integrations

```
src/features/integrations/
├── components/
│   ├── integrations-page.tsx
│   ├── integration-card.tsx
│   ├── google-connect-button.tsx
│   └── jira-connect-button.tsx
├── hooks/
│   └── use-integrations.ts
├── services/
│   └── integration.service.ts
├── types/
│   └── integration.types.ts
└── index.ts
```

### Feature: Settings

```
src/features/settings/
├── components/
│   ├── profile-settings-form.tsx
│   ├── team-management.tsx
│   ├── organization-settings.tsx
│   ├── notification-preferences.tsx
│   └── invite-user-dialog.tsx
├── hooks/
│   ├── use-profile.ts
│   └── use-team.ts
├── services/
│   ├── profile.service.ts
│   └── team.service.ts
├── types/
│   └── settings.types.ts
└── index.ts
```

## Infrastructure (`src/lib/`)

```
src/lib/
├── supabase/
│   ├── client.ts               # Browser Supabase client
│   ├── server.ts               # Server Supabase client (cookies)
│   ├── middleware.ts            # Middleware Supabase client
│   └── admin.ts                # Service role client (server only)
│
├── integrations/
│   ├── google/
│   │   ├── oauth.ts            # OAuth flow helpers
│   │   ├── drive.client.ts     # Google Drive operations
│   │   └── sheets.client.ts    # Google Sheets operations
│   ├── jira/
│   │   ├── client.ts           # Jira REST API client
│   │   └── types.ts            # Jira-specific types
│   ├── make/
│   │   └── webhook.handler.ts  # Make.com webhook processing
│   └── index.ts
│
├── errors/
│   ├── app-error.ts
│   ├── not-found-error.ts
│   ├── forbidden-error.ts
│   └── validation-error.ts
│
├── validations/
│   ├── candidate.schema.ts
│   ├── vacancy.schema.ts
│   └── auth.schema.ts
│
├── utils/
│   ├── cn.ts                   # clsx + tailwind-merge (existing)
│   ├── format-date.ts
│   ├── format-name.ts
│   └── permissions.ts          # Role check helpers
│
├── motion/
│   └── presets.ts              # Framer Motion animation presets
│
└── constants/
    ├── routes.ts               # Route path constants
    └── roles.ts                # Role definitions and permissions
```

## Global Hooks (`src/hooks/`)

Only hooks used across multiple features:

```
src/hooks/
├── use-debounce.ts
├── use-media-query.ts
├── use-local-storage.ts
└── use-permissions.ts
```

Feature-specific hooks stay inside their feature folder.

## Global Stores (`src/stores/`)

Only UI state stores used across the app:

```
src/stores/
├── sidebar.store.ts
└── theme.store.ts
```

Feature-specific stores (e.g., filter persistence) live in the feature folder.

## Global Types (`src/types/`)

```
src/types/
├── database.types.ts           # Auto-generated from Supabase schema
├── common.types.ts             # PaginatedResult, ApiResponse, SortOrder
└── global.d.ts                 # Ambient type declarations
```

## Config (`src/config/`)

```
src/config/
├── site.ts                     # App name, description, URLs
├── navigation.ts               # Sidebar navigation items by role
└── query-defaults.ts           # Default React Query options
```

## Supabase (`supabase/`)

```
supabase/
├── migrations/                 # SQL migration files (timestamped)
│   ├── 000001_initial_schema.sql
│   ├── 000002_rls_policies.sql
│   └── ...
├── seed.sql                    # Development seed data
└── config.toml                 # Supabase local config
```

## Naming Conventions

| Item | Convention | Example |
|------|-----------|---------|
| Directories | kebab-case | `candidate-profile/` |
| Component files | kebab-case | `candidate-list.tsx` |
| Service files | kebab-case + `.service.ts` | `candidate.service.ts` |
| Hook files | kebab-case, `use-` prefix | `use-candidates.ts` |
| Type files | kebab-case + `.types.ts` | `candidate.types.ts` |
| Schema files | kebab-case + `.schema.ts` | `candidate.schema.ts` |
| Store files | kebab-case + `.store.ts` | `sidebar.store.ts` |
| Constants | kebab-case | `query-keys.ts`, `pipeline-stages.ts` |
| Migrations | timestamp prefix | `000001_initial_schema.sql` |

## Import Aliases

Defined in `tsconfig.json`:

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

Usage:

```typescript
import { Button } from '@/components/ui/button';
import { CandidateList } from '@/features/candidates';
import { cn } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';
import type { Candidate } from '@/features/candidates';
```

## File Creation Checklist

When adding a new feature or extending an existing one:

1. Create feature folder under `src/features/<name>/`
2. Add subdirectories: `components/`, `hooks/`, `services/`, `types/`, `constants/`
3. Create `index.ts` barrel with public exports
4. Add route(s) under `src/app/(dashboard)/<name>/`
5. Add navigation entry in `src/config/navigation.ts`
6. Add Supabase migration if new tables needed
7. Add query keys in `constants/query-keys.ts`
8. Update relevant documentation

## Related Documents

- Architecture: [02_Project_Architecture.md](./02_Project_Architecture.md)
- Components: [06_Component_Architecture.md](./06_Component_Architecture.md)
- Routing: [05_Routing.md](./05_Routing.md)
