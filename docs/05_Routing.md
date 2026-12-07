# 05 — Routing

## Overview

December One uses the Next.js 15 App Router with route groups for authentication and dashboard separation. All routes are defined under `src/app/` with middleware-based protection.

## Route Map

### Public Routes (Auth Group)

| Path | Page | Description |
|------|------|-------------|
| `/login` | Login page | Email/password authentication |
| `/forgot-password` | Forgot password | Request password reset email |
| `/reset-password` | Reset password | Set new password (token from email) |

Layout: `(auth)/layout.tsx` — centered card layout, no sidebar, no authentication required.

### Protected Routes (Dashboard Group)

| Path | Page | Roles | Description |
|------|------|-------|-------------|
| `/dashboard` | Dashboard | All | Role-aware landing page |
| `/candidates` | Candidate list | All | Search, filter, paginate candidates |
| `/candidates/[id]` | Candidate profile | All* | Full candidate detail view |
| `/vacancies` | Vacancy list | All | Manage job openings |
| `/vacancies/[id]` | Vacancy detail | All* | Vacancy detail with assigned candidates |
| `/statistics` | Statistics | Admin, Team Lead | Analytics and charts |
| `/statistics/me` | My statistics | Recruiter | Individual recruiter metrics |
| `/integrations` | Integrations | Admin | External service connections |
| `/settings` | Profile settings | All | User profile and preferences |
| `/settings/team` | Team management | Admin, Team Lead | Manage team members |
| `/settings/organization` | Org settings | Admin | Organization configuration |

*Recruiters see only assigned candidates/vacancies (enforced by RLS + service layer).

### API Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/webhooks/make` | Webhook secret | Make.com automation callbacks |
| `POST` | `/api/webhooks/jira` | Webhook secret | Jira event notifications |
| `GET` | `/api/integrations/google/authorize` | Session | Initiate Google OAuth |
| `GET` | `/api/integrations/google/callback` | Session | Google OAuth callback |
| `GET` | `/api/integrations/jira/authorize` | Session | Initiate Jira OAuth |
| `GET` | `/api/integrations/jira/callback` | Session | Jira OAuth callback |
| `POST` | `/api/export/sheets` | Session (Admin/TL) | Export data to Google Sheets |

## Route Groups

### `(auth)` Group

```
src/app/(auth)/
├── layout.tsx          # AuthLayout: centered, minimal
├── login/page.tsx
├── forgot-password/page.tsx
└── reset-password/page.tsx
```

**Layout behavior:**
- Full viewport height, centered content
- December One logo/branding at top
- Card container for form (max-w-md)
- No sidebar, no top bar
- Redirect to `/dashboard` if already authenticated

### `(dashboard)` Group

```
src/app/(dashboard)/
├── layout.tsx          # DashboardLayout: sidebar + topbar + content
├── dashboard/page.tsx
├── candidates/
│   ├── page.tsx
│   └── [id]/page.tsx
├── vacancies/
│   ├── page.tsx
│   └── [id]/page.tsx
├── statistics/
│   ├── page.tsx
│   └── me/page.tsx
├── integrations/page.tsx
└── settings/
    ├── page.tsx
    ├── team/page.tsx
    └── organization/page.tsx
```

**Layout behavior:**
- Fixed sidebar (left), top bar (top), scrollable content area
- Sidebar shows role-filtered navigation items
- Top bar shows breadcrumbs, search, user menu
- Content area with `p-6` padding

## Middleware

**File**: `src/middleware.ts`

```typescript
// Pseudocode — actual implementation
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Refresh Supabase session
  const { session, response } = await updateSession(request);

  // 2. Public routes — allow through
  if (isPublicRoute(pathname)) {
    if (session && pathname === '/login') {
      return redirect('/dashboard');
    }
    return response;
  }

  // 3. Protected routes — require session
  if (!session) {
    return redirect('/login', { callbackUrl: pathname });
  }

  // 4. Role-based route access
  const userRole = session.user.role;
  const requiredRoles = getRouteRoles(pathname);

  if (requiredRoles && !requiredRoles.includes(userRole)) {
    return redirect('/dashboard'); // or /unauthorized
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
};
```

### Route Permission Map

```typescript
// src/config/routes.ts
export const ROUTE_PERMISSIONS: Record<string, Role[]> = {
  '/dashboard': ['admin', 'team_lead', 'recruiter'],
  '/candidates': ['admin', 'team_lead', 'recruiter'],
  '/candidates/[id]': ['admin', 'team_lead', 'recruiter'],
  '/vacancies': ['admin', 'team_lead', 'recruiter'],
  '/vacancies/[id]': ['admin', 'team_lead', 'recruiter'],
  '/statistics': ['admin', 'team_lead'],
  '/statistics/me': ['admin', 'team_lead', 'recruiter'],
  '/integrations': ['admin'],
  '/settings': ['admin', 'team_lead', 'recruiter'],
  '/settings/team': ['admin', 'team_lead'],
  '/settings/organization': ['admin'],
};
```

## Navigation Configuration

```typescript
// src/config/navigation.ts
export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  roles: Role[];
  badge?: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: ['admin', 'team_lead', 'recruiter'],
  },
  {
    title: 'Candidates',
    href: '/candidates',
    icon: Users,
    roles: ['admin', 'team_lead', 'recruiter'],
  },
  {
    title: 'Vacancies',
    href: '/vacancies',
    icon: Briefcase,
    roles: ['admin', 'team_lead', 'recruiter'],
  },
  {
    title: 'Statistics',
    href: '/statistics',
    icon: BarChart3,
    roles: ['admin', 'team_lead'],
  },
  {
    title: 'Integrations',
    href: '/integrations',
    icon: Plug,
    roles: ['admin'],
  },
  {
    title: 'Settings',
    href: '/settings',
    icon: Settings,
    roles: ['admin', 'team_lead', 'recruiter'],
  },
];
```

Sidebar renders only items where `item.roles.includes(currentUser.role)`.

## Page Patterns

### List Page

```typescript
// src/app/(dashboard)/candidates/page.tsx
import { CandidateListPage } from '@/features/candidates';

export const metadata = {
  title: 'Candidates | December One',
};

export default function CandidatesPage() {
  return <CandidateListPage />;
}
```

Pages are one-liners that delegate to feature page components.

### Detail Page (Dynamic Route)

```typescript
// src/app/(dashboard)/candidates/[id]/page.tsx
import { CandidateProfilePage } from '@/features/candidates';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  // Optionally fetch candidate name for title
  return { title: `Candidate | December One` };
}

export default async function CandidateDetailPage({ params }: Props) {
  const { id } = await params;
  return <CandidateProfilePage candidateId={id} />;
}
```

### Root Page

```typescript
// src/app/page.tsx
import { redirect } from 'next/navigation';

export default function RootPage() {
  redirect('/dashboard');
}
```

Middleware handles redirecting unauthenticated users to `/login`.

## Breadcrumbs

Generated dynamically from the current path:

| Path | Breadcrumbs |
|------|--------------|
| `/dashboard` | Dashboard |
| `/candidates` | Candidates |
| `/candidates/abc-123` | Candidates → John Doe |
| `/vacancies` | Vacancies |
| `/vacancies/xyz-789` | Vacancies → Senior Developer |
| `/settings/team` | Settings → Team |

Entity names (candidate name, vacancy title) are fetched client-side for breadcrumb display.

## Route Constants

```typescript
// src/lib/constants/routes.ts
export const ROUTES = {
  LOGIN: '/login',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  DASHBOARD: '/dashboard',
  CANDIDATES: '/candidates',
  CANDIDATE: (id: string) => `/candidates/${id}`,
  VACANCIES: '/vacancies',
  VACANCY: (id: string) => `/vacancies/${id}`,
  STATISTICS: '/statistics',
  STATISTICS_ME: '/statistics/me',
  INTEGRATIONS: '/integrations',
  SETTINGS: '/settings',
  SETTINGS_TEAM: '/settings/team',
  SETTINGS_ORG: '/settings/organization',
} as const;
```

Always use route constants — never hardcode path strings in components.

## Redirect Rules

| Condition | From | To |
|-----------|------|----|
| No session | Any protected route | `/login?callbackUrl=<path>` |
| Has session | `/login` | `/dashboard` |
| Wrong role | Restricted route | `/dashboard` |
| Root `/` | Any | `/dashboard` (middleware handles auth) |
| Unknown path | `*` | `not-found.tsx` |

## Layout Hierarchy

```
RootLayout (html, body, fonts, providers)
├── AuthLayout (centered card)          ← (auth) group
│   ├── LoginPage
│   ├── ForgotPasswordPage
│   └── ResetPasswordPage
└── DashboardLayout (sidebar + topbar)  ← (dashboard) group
    ├── DashboardPage
    ├── CandidatesPage
    │   └── CandidateProfilePage
    ├── VacanciesPage
    │   └── VacancyDetailPage
    ├── StatisticsPage
    ├── IntegrationsPage
    └── SettingsPages
```

## Related Documents

- Architecture: [02_Project_Architecture.md](./02_Project_Architecture.md)
- Folder structure: [03_Folder_Structure.md](./03_Folder_Structure.md)
- API routes: [08_API_Architecture.md](./08_API_Architecture.md)
