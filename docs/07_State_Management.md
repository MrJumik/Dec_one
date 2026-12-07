# 07 — State Management

## Overview

December One uses a dual-state architecture separating **server state** (React Query) from **client state** (Zustand). This avoids the common anti-pattern of storing API data in global client stores.

```
┌─────────────────────────────────────────────────┐
│                  Components                       │
├──────────────┬──────────────────────────────────┤
│  React Query │           Zustand                 │
│  (server     │           (client UI state)      │
│   state)     │                                  │
│              │  • Sidebar open/closed            │
│  • Candidates│  • Theme preference               │
│  • Vacancies │  • Active modal ID                │
│  • Stats     │  • Filter UI state (optional)     │
│  • Profile   │  • Bulk selection IDs             │
│  • Dashboard │                                  │
├──────────────┴──────────────────────────────────┤
│              Supabase / API                      │
└─────────────────────────────────────────────────┘
```

## React Query (Server State)

### Provider Setup

```typescript
// components/providers/query-provider.tsx
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { QUERY_DEFAULTS } from '@/config/query-defaults';

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: QUERY_DEFAULTS })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
```

### Default Options

```typescript
// config/query-defaults.ts
export const QUERY_DEFAULTS = {
  queries: {
    staleTime: 30 * 1000,         // 30 seconds
    gcTime: 5 * 60 * 1000,        // 5 minutes (formerly cacheTime)
    retry: 1,
    refetchOnWindowFocus: true,
  },
  mutations: {
    retry: 0,
  },
};
```

### Query Key Factories

Every feature defines a query key factory in `constants/query-keys.ts`:

```typescript
// features/candidates/constants/query-keys.ts
import type { CandidateFilters } from '../types/candidate.types';

export const candidateKeys = {
  all: ['candidates'] as const,
  lists: () => [...candidateKeys.all, 'list'] as const,
  list: (filters: CandidateFilters) => [...candidateKeys.lists(), filters] as const,
  details: () => [...candidateKeys.all, 'detail'] as const,
  detail: (id: string) => [...candidateKeys.details(), id] as const,
  timeline: (id: string) => [...candidateKeys.detail(id), 'timeline'] as const,
  notes: (id: string) => [...candidateKeys.detail(id), 'notes'] as const,
};
```

```typescript
// features/vacancies/constants/query-keys.ts
export const vacancyKeys = {
  all: ['vacancies'] as const,
  lists: () => [...vacancyKeys.all, 'list'] as const,
  list: (filters: VacancyFilters) => [...vacancyKeys.lists(), filters] as const,
  details: () => [...vacancyKeys.all, 'detail'] as const,
  detail: (id: string) => [...vacancyKeys.details(), id] as const,
};
```

```typescript
// features/statistics/constants/query-keys.ts
export const statisticsKeys = {
  all: ['statistics'] as const,
  dashboard: (role: Role) => [...statisticsKeys.all, 'dashboard', role] as const,
  pipeline: (filters: StatsFilters) => [...statisticsKeys.all, 'pipeline', filters] as const,
  recruiter: (id: string, filters: StatsFilters) =>
    [...statisticsKeys.all, 'recruiter', id, filters] as const,
  team: (teamId: string, filters: StatsFilters) =>
    [...statisticsKeys.all, 'team', teamId, filters] as const,
};
```

### Query Hooks

```typescript
// features/candidates/hooks/use-candidates.ts
export function useCandidates(filters: CandidateFilters) {
  return useQuery({
    queryKey: candidateKeys.list(filters),
    queryFn: () => candidateService.getCandidates(getSupabaseClient(), filters),
    placeholderData: keepPreviousData,
  });
}

// features/candidates/hooks/use-candidate.ts
export function useCandidate(id: string) {
  return useQuery({
    queryKey: candidateKeys.detail(id),
    queryFn: () => candidateService.getById(getSupabaseClient(), id),
    enabled: !!id,
  });
}
```

### Mutation Hooks

```typescript
// features/candidates/hooks/use-candidate-mutations.ts
export function useCreateCandidate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateCandidateInput) =>
      candidateService.create(getSupabaseClient(), input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: candidateKeys.lists() });
      toast.success('Candidate created');
    },
    onError: (error: AppError) => {
      toast.error(error.message);
    },
  });
}

export function useUpdateCandidateStage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: PipelineStage }) =>
      candidateService.updateStage(getSupabaseClient(), id, stage),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: candidateKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: candidateKeys.lists() });
      toast.success('Stage updated');
    },
    onError: (error: AppError) => {
      toast.error(error.message);
    },
  });
}
```

### Optimistic Updates

For high-frequency interactions (stage changes):

```typescript
export function useUpdateCandidateStageOptimistic() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, stage }) => candidateService.updateStage(supabase, id, stage),
    onMutate: async ({ id, stage }) => {
      await queryClient.cancelQueries({ queryKey: candidateKeys.detail(id) });
      const previous = queryClient.getQueryData(candidateKeys.detail(id));
      queryClient.setQueryData(candidateKeys.detail(id), (old: Candidate) => ({
        ...old,
        stage,
      }));
      return { previous };
    },
    onError: (_err, { id }, context) => {
      queryClient.setQueryData(candidateKeys.detail(id), context?.previous);
      toast.error('Failed to update stage');
    },
    onSettled: (_, __, { id }) => {
      queryClient.invalidateQueries({ queryKey: candidateKeys.detail(id) });
    },
  });
}
```

### Stale Time Configuration

| Query | staleTime | Rationale |
|-------|-----------|-----------|
| Candidate list | 30s | Frequently updated by team |
| Candidate detail | 60s | Detail changes less often |
| Vacancy list | 60s | Vacancies change infrequently |
| Dashboard stats | 5min | Aggregated, expensive to compute |
| User profile | 10min | Rarely changes |
| Integration status | 5min | Checked periodically |
| Statistics charts | 5min | Heavy queries, date-filtered |

## Zustand (Client State)

### Global Stores

```typescript
// stores/sidebar.store.ts
interface SidebarState {
  isOpen: boolean;
  isMobile: boolean;
  toggle: () => void;
  setOpen: (open: boolean) => void;
  setMobile: (mobile: boolean) => void;
}

export const useSidebarStore = create<SidebarState>((set) => ({
  isOpen: true,
  isMobile: false,
  toggle: () => set((s) => ({ isOpen: !s.isOpen })),
  setOpen: (open) => set({ isOpen: open }),
  setMobile: (mobile) => set({ isMobile: mobile }),
}));
```

### Feature-Scoped Stores

For UI state that spans multiple components within a feature:

```typescript
// features/candidates/stores/selection.store.ts
interface SelectionState {
  selectedIds: Set<string>;
  toggle: (id: string) => void;
  selectAll: (ids: string[]) => void;
  clear: () => void;
  isSelected: (id: string) => boolean;
}

export const useSelectionStore = create<SelectionState>((set, get) => ({
  selectedIds: new Set(),
  toggle: (id) => {
    const next = new Set(get().selectedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    set({ selectedIds: next });
  },
  selectAll: (ids) => set({ selectedIds: new Set(ids) }),
  clear: () => set({ selectedIds: new Set() }),
  isSelected: (id) => get().selectedIds.has(id),
}));
```

### When to Use Zustand vs React Query vs Local State

| State Type | Solution | Example |
|-----------|----------|---------|
| API data | React Query | Candidate list, vacancy detail |
| URL-driven filters | URL search params | `?stage=screening&page=2` |
| Ephemeral UI (single component) | useState | Dropdown open, form input |
| Cross-component UI (same feature) | Zustand (feature store) | Bulk selection, active tab |
| Cross-feature UI | Zustand (global store) | Sidebar state, theme |
| Form data | React Hook Form | Create candidate form |
| Persisted preferences | Zustand + localStorage | Column visibility, page size |

## URL State (Search Params)

Filters and pagination should be reflected in the URL for shareability and back-button support:

```typescript
// features/candidates/hooks/use-candidate-filters.ts
export function useCandidateFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters: CandidateFilters = {
    search: searchParams.get('search') ?? '',
    stage: searchParams.get('stage') as PipelineStage | null,
    vacancyId: searchParams.get('vacancy') ?? null,
    page: Number(searchParams.get('page') ?? 1),
    pageSize: Number(searchParams.get('pageSize') ?? 20),
  };

  const setFilters = (updates: Partial<CandidateFilters>) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) params.set(key, String(value));
      else params.delete(key);
    });
    router.push(`${pathname}?${params.toString()}`);
  };

  return { filters, setFilters };
}
```

## Realtime Cache Invalidation

Supabase Realtime events trigger React Query invalidation:

```typescript
// features/candidates/hooks/use-candidate-realtime.ts
export function useCandidateRealtime(candidateId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel(`candidate:${candidateId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'candidates',
        filter: `id=eq.${candidateId}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: candidateKeys.detail(candidateId) });
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'candidate_activities',
        filter: `candidate_id=eq.${candidateId}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: candidateKeys.timeline(candidateId) });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [candidateId, queryClient]);
}
```

## Server-Side Prefetching

For SSR pages, prefetch data on the server and dehydrate into the client cache:

```typescript
// In a Server Component or layout
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query';

async function CandidatesPage() {
  const queryClient = new QueryClient();
  const supabase = createServerClient();

  await queryClient.prefetchQuery({
    queryKey: candidateKeys.list(defaultFilters),
    queryFn: () => candidateService.getCandidates(supabase, defaultFilters),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CandidateListPage />
    </HydrationBoundary>
  );
}
```

## Cache Invalidation Matrix

| Mutation | Invalidates |
|----------|--------------|
| Create candidate | `candidateKeys.lists()`, dashboard stats |
| Update candidate | `candidateKeys.detail(id)`, `candidateKeys.lists()` |
| Delete candidate | `candidateKeys.lists()`, dashboard stats |
| Change stage | `candidateKeys.detail(id)`, `candidateKeys.lists()`, statistics |
| Add note | `candidateKeys.notes(id)`, `candidateKeys.timeline(id)` |
| Create vacancy | `vacancyKeys.lists()` |
| Assign recruiter | `vacancyKeys.detail(id)`, `candidateKeys.lists()` |
| Update profile | User profile query |
| Connect integration | Integration status query |

## Form State

React Hook Form manages all form state independently:

```typescript
const form = useForm<CreateCandidateInput>({
  resolver: zodResolver(createCandidateSchema),
  defaultValues: {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    vacancyId: '',
  },
});
```

Forms do not use Zustand or React Query for field state. On submit, the form calls a mutation hook.

## Related Documents

- Architecture: [02_Project_Architecture.md](./02_Project_Architecture.md)
- API architecture: [08_API_Architecture.md](./08_API_Architecture.md)
- Component architecture: [06_Component_Architecture.md](./06_Component_Architecture.md)
