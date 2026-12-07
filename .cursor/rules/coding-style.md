# Coding Style Rules

TypeScript and code conventions for December One. Full reference: `docs/11_Code_Standards.md`.

## TypeScript

- Enable and respect `strict: true` — no exceptions
- Prefer `const` over `let`; never use `var`
- Use explicit return types on exported functions and service methods
- Avoid type assertions (`as`) — use type guards or Zod parsing instead
- Use `satisfies` for config objects that need literal inference

```typescript
// ✅ Explicit, typed service export
export async function createCandidate(
  supabase: SupabaseClient,
  input: CreateCandidateInput
): Promise<Candidate> { ... }

// ✅ Zod inference for form types
const createCandidateSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
});
type CreateCandidateInput = z.infer<typeof createCandidateSchema>;
```

## Naming Conventions

| Entity | Convention | Example |
|--------|-------------|---------|
| Files (components) | kebab-case | `candidate-list.tsx` |
| Files (utilities) | kebab-case | `format-date.ts` |
| React components | PascalCase | `CandidateList` |
| Hooks | camelCase, `use` prefix | `useCandidates` |
| Services | camelCase + `.service.ts` | `candidate.service.ts` |
| Types/Interfaces | PascalCase | `Candidate`, `CandidateFilters` |
| Constants | SCREAMING_SNAKE or camelCase object | `PIPELINE_STAGES` |
| Query keys | camelCase factory | `candidateKeys.list()` |
| Zustand stores | camelCase + `Store` suffix | `useSidebarStore` |
| Enums | PascalCase | `CandidateStatus` |

## Imports

Order imports in this sequence (blank line between groups):

```typescript
// 1. React / Next.js
import { useState } from 'react';
import Link from 'next/link';

// 2. Third-party
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

// 3. Internal — absolute aliases
import { Button } from '@/components/ui/button';
import { candidateService } from '@/features/candidates';
import { cn } from '@/lib/utils';

// 4. Relative (same feature only)
import { CandidateStatusBadge } from './candidate-status-badge';
```

Use `@/` aliases for cross-feature imports. Relative imports only within the same feature folder.

## React Components

```typescript
// Preferred component structure
interface CandidateCardProps {
  candidate: Candidate;
  onSelect?: (id: string) => void;
}

export function CandidateCard({ candidate, onSelect }: CandidateCardProps) {
  // hooks
  // derived state
  // handlers
  // render
}
```

- Props interface named `<ComponentName>Props`
- Destructure props in function signature
- No default exports for components (except Next.js pages/layouts)
- Extract handlers only when they contain logic; inline simple callbacks

## Async & Error Handling

```typescript
// ✅ Service layer
export async function updateCandidateStage(
  supabase: SupabaseClient,
  id: string,
  stage: PipelineStage
): Promise<Candidate> {
  const { data, error } = await supabase
    .from('candidates')
    .update({ stage })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new AppError('CANDIDATE_UPDATE_FAILED', error.message, 500);
  if (!data) throw new NotFoundError('Candidate not found');
  return mapCandidate(data);
}

// ✅ Hook layer — surface to UI
const mutation = useMutation({
  mutationFn: (input) => updateCandidateStage(supabase, input.id, input.stage),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: candidateKeys.all });
    toast.success('Stage updated');
  },
  onError: (error: AppError) => {
    toast.error(error.message);
  },
});
```

## React Query Conventions

- Define query key factories in `features/*/constants/query-keys.ts`
- Colocate query hooks with their feature
- Set appropriate `staleTime` — lists: 30s, detail: 60s, stats: 5min
- Use `placeholderData: keepPreviousData` for paginated lists

```typescript
export const candidateKeys = {
  all: ['candidates'] as const,
  lists: () => [...candidateKeys.all, 'list'] as const,
  list: (filters: CandidateFilters) => [...candidateKeys.lists(), filters] as const,
  details: () => [...candidateKeys.all, 'detail'] as const,
  detail: (id: string) => [...candidateKeys.details(), id] as const,
};
```

## Zustand Conventions

```typescript
interface SidebarStore {
  isOpen: boolean;
  toggle: () => void;
  setOpen: (open: boolean) => void;
}

export const useSidebarStore = create<SidebarStore>((set) => ({
  isOpen: true,
  toggle: () => set((s) => ({ isOpen: !s.isOpen })),
  setOpen: (open) => set({ isOpen: open }),
}));
```

- One store per UI concern
- No async logic in stores — use React Query
- Use selectors to prevent unnecessary re-renders: `useSidebarStore((s) => s.isOpen)`

## Forms

- Always use React Hook Form + Zod resolver
- Reuse schema for both client validation and server action input parsing
- Show field-level errors below inputs
- Disable submit button while `isSubmitting`

## Comments

- Code should be self-documenting via clear naming
- Comment only: non-obvious business rules, workarounds, security constraints
- Use `// TODO:` sparingly with ticket/issue reference

## Formatting

- 2-space indentation
- Single quotes for strings
- Trailing commas in multiline objects/arrays
- Max line length: 100 characters (soft)
- Run ESLint before committing

## File Size Guidelines

| File Type | Soft Limit |
|-----------|-----------|
| Component | 150 lines |
| Service | 200 lines |
| Hook | 80 lines |

Split files that exceed limits. Extract sub-components, helper functions, or service methods.
