# 11 — Code Standards

## TypeScript

### Compiler Configuration

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "esModuleInterop": true,
    "moduleResolution": "bundler",
    "jsx": "preserve",
    "paths": { "@/*": ["./src/*"] }
  }
}
```

### Type Rules

| Rule | Detail |
|------|--------|
| No `any` | Use `unknown` and narrow with type guards |
| No `@ts-ignore` | Fix the type error or use `@ts-expect-error` with comment |
| Explicit exports | All exported functions have explicit return types |
| Zod inference | Derive form/API types from Zod schemas |
| DB types | Generated from Supabase — never hand-write DB row types |
| Null handling | Use `| null` not `| undefined` for nullable DB fields |

```typescript
// ✅ Type derived from schema
const schema = z.object({ name: z.string() });
type Input = z.infer<typeof schema>;

// ✅ Explicit return type on exports
export function formatName(first: string, last: string): string {
  return `${first} ${last}`;
}

// ✅ Type guard
function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
```

## Naming Conventions

### Files

| Type | Pattern | Example |
|------|---------|---------|
| Component | `kebab-case.tsx` | `candidate-list.tsx` |
| Hook | `use-kebab-case.ts` | `use-candidates.ts` |
| Service | `kebab-case.service.ts` | `candidate.service.ts` |
| Type definitions | `kebab-case.types.ts` | `candidate.types.ts` |
| Zod schema | `kebab-case.schema.ts` | `candidate.schema.ts` |
| Store | `kebab-case.store.ts` | `sidebar.store.ts` |
| Constants | `kebab-case.ts` | `query-keys.ts` |
| Utility | `kebab-case.ts` | `format-date.ts` |
| Test | `kebab-case.test.ts` | `candidate.service.test.ts` |

### Code

| Entity | Convention | Example |
|--------|-----------|---------|
| Component | PascalCase | `CandidateList` |
| Hook | camelCase, `use` prefix | `useCandidates` |
| Function | camelCase | `getCandidates` |
| Variable | camelCase | `candidateList` |
| Constant | SCREAMING_SNAKE | `PIPELINE_STAGES` |
| Type/Interface | PascalCase | `Candidate`, `CandidateFilters` |
| Enum | PascalCase | `CandidateStatus` |
| Enum values | snake_case | `phone_screen` |
| Query keys | camelCase factory | `candidateKeys.list()` |
| CSS classes | Tailwind utilities | `text-sm font-medium` |
| Env vars | SCREAMING_SNAKE | `NEXT_PUBLIC_SUPABASE_URL` |

## Import Organization

```typescript
// 1. React / Next.js
import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

// 2. Third-party libraries
import { useQuery, useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { toast } from 'sonner';

// 3. Internal — absolute imports (@/)
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { candidateService } from '@/features/candidates';
import { cn } from '@/lib/utils';

// 4. Relative — same feature only
import { candidateKeys } from '../constants/query-keys';
import type { Candidate } from '../types/candidate.types';
```

Rules:
- No wildcard imports (`import * as`)
- Type-only imports use `import type`
- No default imports from internal modules (except Next.js pages)
- No circular dependencies between features

## Component Standards

### Structure

```typescript
'use client'; // only when required

import type { ComponentProps } from 'react';

interface CandidateRowProps {
  candidate: Candidate;
  onSelect: (id: string) => void;
}

export function CandidateRow({ candidate, onSelect }: CandidateRowProps) {
  const handleClick = useCallback(() => {
    onSelect(candidate.id);
  }, [candidate.id, onSelect]);

  return (
    <TableRow onClick={handleClick} className="cursor-pointer">
      {/* ... */}
    </TableRow>
  );
}
```

### Rules

- One exported component per file
- Props interface named `<ComponentName>Props`
- No inline types in function signatures for exported components
- Event handlers extracted when they contain logic
- No index signatures on props interfaces
- Default to named exports (except Next.js page/layout files)

## Service Standards

```typescript
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import { AppError, NotFoundError } from '@/lib/errors';

type Supabase = SupabaseClient<Database>;

export async function getById(supabase: Supabase, id: string): Promise<Candidate> {
  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') throw new NotFoundError('Candidate not found');
    throw new AppError('CANDIDATE_FETCH_FAILED', error.message, 500);
  }

  return mapCandidate(data);
}
```

### Rules

- No React imports in services
- Accept Supabase client as first parameter
- Map DB rows to domain types before returning
- Throw domain errors, never return null for missing required data
- One service file per entity (candidate.service.ts, vacancy.service.ts)

## Error Handling

```typescript
// ❌ Never
try { await fetchData(); } catch (e) {}

// ❌ Never
catch (e: any) { console.log(e); }

// ✅ Service
if (error) throw new AppError('FETCH_FAILED', error.message, 500);

// ✅ Hook
onError: (error: AppError) => { toast.error(error.message); }

// ✅ Route handler
catch (error) { return handleRouteError(error); }
```

## Git Conventions

### Branch Naming

```
feature/candidate-bulk-actions
fix/stage-change-activity-log
refactor/extract-data-table
docs/api-architecture
chore/update-dependencies
```

### Commit Messages

Follow conventional commits:

```
feat(candidates): add bulk stage change action
fix(auth): redirect to callback URL after login
refactor(vacancies): extract filter logic to hook
docs: add database schema documentation
chore: update react-query to v5.101
```

Format: `<type>(<scope>): <description>`

Types: `feat`, `fix`, `refactor`, `docs`, `chore`, `test`, `style`, `perf`

### Pull Request Guidelines

- One feature/fix per PR
- Include test plan in PR description
- Update docs if architecture/routes/schema changes
- No unrelated changes (formatting, refactoring) mixed with features
- Require passing lint before merge

## ESLint

Using `eslint-config-next` with these additional preferences:

- No unused variables (prefix with `_` if intentionally unused)
- No console.log in production code (use console.error for server errors)
- Prefer `const` over `let`
- No nested ternaries beyond one level

Run before every commit: `npm run lint`

## Testing Standards (when implemented)

### Framework

- **Unit tests**: Vitest
- **Component tests**: React Testing Library
- **E2E tests**: Playwright

### What to Test

| Layer | Test Focus | Priority |
|-------|-----------|----------|
| Services | Business logic, error cases, mapping | High |
| Hooks | Query/mutation behavior with MSW | Medium |
| Components | User interactions, rendering states | Medium |
| API routes | Request/response, auth, validation | High |
| E2E | Critical flows (login, create candidate, change stage) | High |

### What NOT to Test

- shadcn/ui primitives (tested by the library)
- Pure Tailwind styling
- Generated Supabase types
- Static configuration files

### Test File Location

Co-located with source files:

```
features/candidates/
├── services/
│   ├── candidate.service.ts
│   └── candidate.service.test.ts
├── hooks/
│   ├── use-candidates.ts
│   └── use-candidates.test.ts
```

### Test Naming

```typescript
describe('candidateService', () => {
  describe('getById', () => {
    it('returns mapped candidate when found', async () => { ... });
    it('throws NotFoundError when candidate does not exist', async () => { ... });
    it('throws AppError on database error', async () => { ... });
  });
});
```

## Environment & Secrets

- All secrets in `.env.local` (git-ignored)
- `NEXT_PUBLIC_` prefix only for values safe to expose to the browser
- Never log tokens, passwords, or PII
- Service role key used only in server-side code (API routes, webhooks)
- OAuth tokens encrypted before storage in database

## Performance Guidelines

- Lazy load heavy components with `next/dynamic`
- Use React Query staleTime to prevent unnecessary refetches
- Paginate all list queries (never fetch all records)
- Use Supabase `select` with specific columns, not `*`, for list queries
- Images via `next/image` with appropriate sizes
- Avoid large client bundles — keep `"use client"` boundaries low

## Documentation in Code

- **Do document**: public API functions in `src/lib/`, complex business rules, non-obvious workarounds
- **Do not document**: obvious code, every function, internal feature implementation details

```typescript
/**
 * Calculates time-to-hire in days from candidate creation to hired stage.
 * Returns null if the candidate has not reached 'hired' stage.
 */
export function calculateTimeToHire(candidate: Candidate): number | null {
  // ...
}
```

## Related Documents

- Coding style rules: [.cursor/rules/coding-style.md](../.cursor/rules/coding-style.md)
- Architecture: [02_Project_Architecture.md](./02_Project_Architecture.md)
- Folder structure: [03_Folder_Structure.md](./03_Folder_Structure.md)
