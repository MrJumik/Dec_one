# 06 — Component Architecture

## Overview

December One components follow a four-tier hierarchy: **UI Primitives → Shared Components → Layout Components → Feature Components**. Each tier has clear ownership, reusability boundaries, and composition rules.

## Component Tiers

```
┌─────────────────────────────────────────────────┐
│  Tier 4: Feature Components                      │
│  src/features/*/components/                      │
│  Domain-specific, single-feature scope           │
├─────────────────────────────────────────────────┤
│  Tier 3: Layout Components                       │
│  src/components/layout/                          │
│  App shell, navigation, page structure           │
├─────────────────────────────────────────────────┤
│  Tier 2: Shared Components                       │
│  src/components/shared/                          │
│  Reusable across 2+ features                     │
├─────────────────────────────────────────────────┤
│  Tier 1: UI Primitives                           │
│  src/components/ui/                              │
│  shadcn/ui base components                       │
└─────────────────────────────────────────────────┘
```

**Composition rule**: higher tiers compose from lower tiers. Feature components never import from other features' internal components.

## Tier 1: UI Primitives

**Location**: `src/components/ui/`
**Source**: shadcn/ui (owned code, not node_modules)
**Editable**: Customize variants and styles, avoid changing core logic

These are atomic, stateless components provided by shadcn. They accept props and render UI — no data fetching, no business logic.

```typescript
// Usage — always through props, never modified in place
<Button variant="outline" size="sm" onClick={handleClick}>
  Export
</Button>
```

## Tier 2: Shared Components

**Location**: `src/components/shared/`
**Purpose**: Reusable patterns needed by multiple features

### PageHeader

Standard page title + description + action buttons.

```typescript
interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  backHref?: string;
}

// Usage
<PageHeader
  title="Candidates"
  description="Manage and track all candidates in your pipeline"
  actions={<Button><Plus /> Add Candidate</Button>}
/>
```

### EmptyState

Consistent empty data display across all list views.

```typescript
interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}
```

### DataTable

Generic table built on TanStack Table + shadcn Table.

```typescript
interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  pagination?: PaginationState;
  onPaginationChange?: (pagination: PaginationState) => void;
  pageCount?: number;
  isLoading?: boolean;
  onRowClick?: (row: TData) => void;
  toolbar?: React.ReactNode;
  emptyState?: EmptyStateProps;
}
```

Sub-components:
- `DataTablePagination` — page controls with "Showing X–Y of Z"
- `DataTableToolbar` — search input + filter slots
- `DataTableColumnHeader` — sortable column header with arrow indicators

### StatusBadge

Pipeline stage and entity status display.

```typescript
interface StatusBadgeProps {
  status: PipelineStage | VacancyStatus;
  size?: 'sm' | 'default';
}
```

Maps status values to Badge variants and labels from constants.

### ConfirmDialog

Reusable confirmation for destructive actions.

```typescript
interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'default' | 'destructive';
  onConfirm: () => void;
  isLoading?: boolean;
}
```

### Loading Skeletons

Layout-matching skeleton components:
- `TableSkeleton` — rows of shimmer blocks matching table columns
- `CardSkeleton` — card-shaped shimmer for KPI cards
- `ProfileSkeleton` — header + tabs + content area shimmer

## Tier 3: Layout Components

**Location**: `src/components/layout/`

### AppLayout

The main dashboard shell wrapping all protected pages.

```typescript
// Composed in (dashboard)/layout.tsx
<AppLayout>
  <AppSidebar />
  <div className="flex flex-1 flex-col">
    <AppTopbar />
    <main className="flex-1 overflow-auto p-6">
      {children}
    </main>
  </div>
</AppLayout>
```

### AppSidebar

- Renders `NAV_ITEMS` filtered by current user role
- Active state based on current pathname
- Collapsible on tablet (`md` breakpoint)
- Sheet/drawer on mobile

### AppTopbar

- Breadcrumb navigation
- Global search (future)
- User menu dropdown (profile, settings, logout)

### UserMenu

```typescript
// Dropdown with:
// - User name + email
// - Avatar
// - Link to Settings
// - Theme toggle
// - Logout action
```

## Tier 4: Feature Components

**Location**: `src/features/<feature>/components/`

Feature components contain domain logic presentation — they fetch data via hooks and render using shared/tier 1 components.

### Candidates Feature Components

#### CandidateListPage

Top-level page component orchestrating the candidate list view.

```typescript
// features/candidates/components/candidate-list-page.tsx
export function CandidateListPage() {
  const [filters, setFilters] = useState<CandidateFilters>(defaultFilters);
  const { data, isLoading } = useCandidates(filters);

  return (
    <>
      <PageHeader title="Candidates" actions={...} />
      <CandidateFilters filters={filters} onChange={setFilters} />
      <CandidateTable
        data={data?.items ?? []}
        isLoading={isLoading}
        pagination={...}
      />
    </>
  );
}
```

#### CandidateTable

Feature-specific table with candidate columns defined.

```typescript
const columns: ColumnDef<Candidate>[] = [
  { accessorKey: 'fullName', header: 'Name', ... },
  { accessorKey: 'email', header: 'Email' },
  { accessorKey: 'stage', header: 'Stage', cell: ({ row }) => (
    <StatusBadge status={row.original.stage} />
  )},
  { accessorKey: 'vacancy', header: 'Vacancy' },
  { accessorKey: 'recruiter', header: 'Recruiter' },
  { accessorKey: 'updatedAt', header: 'Last Updated' },
  { id: 'actions', cell: ({ row }) => <CandidateRowActions candidate={row.original} /> },
];
```

#### CandidateProfilePage

Tabbed detail view for a single candidate.

```typescript
export function CandidateProfilePage({ candidateId }: { candidateId: string }) {
  const { data: candidate, isLoading } = useCandidate(candidateId);
  useCandidateRealtime(candidateId);

  if (isLoading) return <ProfileSkeleton />;
  if (!candidate) return <ErrorState ... />;

  return (
    <>
      <ProfileHeader candidate={candidate} />
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
        </TabsList>
        <TabsContent value="overview"><ProfileOverview candidate={candidate} /></TabsContent>
        <TabsContent value="timeline"><ProfileTimeline candidateId={candidateId} /></TabsContent>
        <TabsContent value="documents"><ProfileDocuments candidateId={candidateId} /></TabsContent>
        <TabsContent value="notes"><ProfileNotes candidateId={candidateId} /></TabsContent>
      </Tabs>
    </>
  );
}
```

#### CandidateForm

Create/edit form using React Hook Form + Zod.

```typescript
interface CandidateFormProps {
  candidate?: Candidate;       // undefined = create mode
  onSuccess: () => void;
  onCancel: () => void;
}
```

Rendered inside a Dialog for create, inline or dialog for edit.

### Dashboard Feature Components

Role-aware dashboard rendering:

```typescript
// features/dashboard/components/dashboard-page.tsx
export function DashboardPage() {
  const { user } = useAuth();

  switch (user.role) {
    case 'admin': return <AdminDashboard />;
    case 'team_lead': return <TeamLeadDashboard />;
    case 'recruiter': return <RecruiterDashboard />;
  }
}
```

Each role dashboard composes KPI cards, charts, and activity feeds from shared data.

## Component Patterns

### Container/Presentational Split

Separate data fetching from rendering when components grow complex:

```typescript
// Container (handles data)
function CandidateListContainer() {
  const { data, isLoading, error } = useCandidates(filters);
  if (error) return <ErrorState ... />;
  return <CandidateListView candidates={data.items} isLoading={isLoading} />;
}

// Presentational (pure render)
function CandidateListView({ candidates, isLoading }: Props) {
  return <DataTable columns={columns} data={candidates} isLoading={isLoading} />;
}
```

Use this split when a component exceeds ~100 lines or needs isolated testing.

### Compound Components

For complex UI with multiple sub-sections:

```typescript
// features/candidates/components/candidate-profile/index.ts
export { ProfileHeader } from './profile-header';
export { ProfileOverview } from './profile-overview';
export { ProfileTimeline } from './profile-timeline';
export { ProfileDocuments } from './profile-documents';
export { ProfileNotes } from './profile-notes';
```

Each sub-component receives only the props it needs.

### Render Props / Slot Pattern

For flexible composition in shared components:

```typescript
<DataTable
  columns={columns}
  data={data}
  toolbar={
    <DataTableToolbar>
      <CandidateFilters ... />
    </DataTableToolbar>
  }
  emptyState={{
    icon: Users,
    title: 'No candidates found',
    description: '...',
    action: <Button>Add Candidate</Button>,
  }}
/>
```

### Modal Pattern

Forms and confirmations use Dialog/Sheet consistently:

```typescript
// Create pattern — Dialog triggered by button
const [open, setOpen] = useState(false);

<Button onClick={() => setOpen(true)}>Add Candidate</Button>
<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Add Candidate</DialogTitle>
    </DialogHeader>
    <CandidateForm onSuccess={() => setOpen(false)} onCancel={() => setOpen(false)} />
  </DialogContent>
</Dialog>
```

## Server vs Client Components

### Server Components (default)

- Page files (`page.tsx`) — async, fetch initial data
- Layout files (`layout.tsx`) — static structure
- Components without interactivity

```typescript
// Server Component — no "use client"
async function VacancyDetailPage({ params }: Props) {
  const vacancy = await vacancyService.getById(supabase, params.id);
  return <VacancyDetail vacancy={vacancy} />;
}
```

### Client Components

Required for:
- Event handlers (onClick, onChange)
- React hooks (useState, useEffect, useQuery)
- Browser APIs (localStorage, window)
- Framer Motion animations

```typescript
'use client';

function CandidateFilters({ filters, onChange }: Props) {
  // Interactive filter controls
}
```

**Boundary rule**: push `"use client"` as deep as possible. A page can be a Server Component that renders a client component for just the interactive filter bar.

## Providers

**Location**: `src/components/providers/`

Wrapping hierarchy in root layout:

```typescript
// app/layout.tsx
<ThemeProvider>
  <QueryProvider>
    <AuthProvider>
      {children}
      <Toaster />
    </AuthProvider>
  </QueryProvider>
</ThemeProvider>
```

| Provider | Purpose |
|----------|---------|
| `ThemeProvider` | Dark/light mode via next-themes |
| `QueryProvider` | React Query client with defaults |
| `AuthProvider` | Current user context from session |

## Component File Template

```typescript
// features/candidates/components/candidate-card.tsx
'use client'; // only if needed

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import type { Candidate } from '../types/candidate.types';

interface CandidateCardProps {
  candidate: Candidate;
  onSelect?: (id: string) => void;
}

export function CandidateCard({ candidate, onSelect }: CandidateCardProps) {
  return (
    <Card
      className="cursor-pointer hover:bg-muted/50 transition-colors"
      onClick={() => onSelect?.(candidate.id)}
    >
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base">{candidate.fullName}</CardTitle>
        <StatusBadge status={candidate.stage} />
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{candidate.email}</p>
      </CardContent>
    </Card>
  );
}
```

## Related Documents

- Design system: [04_Design_System.md](./04_Design_System.md)
- UI/UX guidelines: [10_UI_UX_Guidelines.md](./10_UI_UX_Guidelines.md)
- Folder structure: [03_Folder_Structure.md](./03_Folder_Structure.md)
- State management: [07_State_Management.md](./07_State_Management.md)
