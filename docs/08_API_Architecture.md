# 08 — API Architecture

## Overview

December One uses three API patterns depending on the use case:

| Pattern | Use Case | Location |
|---------|----------|----------|
| **Direct Supabase Client** | CRUD operations, realtime | Feature services via Supabase JS client |
| **Server Actions** | Form mutations, simple operations | `src/features/*/services/` called from actions |
| **Route Handlers** | Webhooks, OAuth callbacks, exports | `src/app/api/` |

Features never call external APIs directly — all third-party communication goes through adapters in `src/lib/integrations/`.

## Supabase Client Architecture

### Client Variants

```typescript
// lib/supabase/client.ts — Browser client
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// lib/supabase/server.ts — Server Component / Server Action client
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { /* getAll, setAll handlers */ } }
  );
}

// lib/supabase/admin.ts — Service role (server only, bypasses RLS)
import { createClient } from '@supabase/supabase-js';

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
```

### Usage Rules

| Client | Where | RLS | Use For |
|--------|-------|-----|---------|
| Browser | Client components, hooks | Yes | User-initiated reads/writes |
| Server | RSC, Server Actions | Yes | Server-side data fetching |
| Admin | API routes, background jobs | No | Webhook processing, admin ops |

**Never** use the admin client in client-side code or expose the service role key.

## Service Layer API

All database operations flow through feature services:

```typescript
// features/candidates/services/candidate.service.ts
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

type CandidateRow = Database['public']['Tables']['candidates']['Row'];

export async function getCandidates(
  supabase: SupabaseClient<Database>,
  filters: CandidateFilters
): Promise<PaginatedResult<Candidate>> {
  let query = supabase
    .from('candidates')
    .select('*, vacancy:vacancies(title), recruiter:profiles(full_name)', { count: 'exact' });

  if (filters.search) {
    query = query.or(
      `first_name.ilike.%${filters.search}%,last_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%`
    );
  }

  if (filters.stage) {
    query = query.eq('stage', filters.stage);
  }

  if (filters.vacancyId) {
    query = query.eq('vacancy_id', filters.vacancyId);
  }

  const from = (filters.page - 1) * filters.pageSize;
  query = query
    .order('updated_at', { ascending: false })
    .range(from, from + filters.pageSize - 1);

  const { data, error, count } = await query;

  if (error) throw new AppError('CANDIDATES_FETCH_FAILED', error.message, 500);

  return {
    items: data.map(mapCandidate),
    total: count ?? 0,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.ceil((count ?? 0) / filters.pageSize),
  };
}
```

### Standard Response Types

```typescript
// types/common.types.ts
interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface ApiResponse<T> {
  data: T;
}

interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
```

## Server Actions

Used for form submissions and mutations initiated from the UI:

```typescript
// features/candidates/actions/candidate.actions.ts
'use server';

import { createClient } from '@/lib/supabase/server';
import { createCandidateSchema } from '@/lib/validations/candidate.schema';
import * as candidateService from '../services/candidate.service';
import { revalidatePath } from 'next/cache';

export async function createCandidateAction(formData: FormData) {
  const supabase = await createClient();

  const parsed = createCandidateSchema.safeParse({
    firstName: formData.get('firstName'),
    lastName: formData.get('lastName'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    vacancyId: formData.get('vacancyId'),
  });

  if (!parsed.success) {
    return { error: { code: 'VALIDATION_ERROR', details: parsed.error.flatten() } };
  }

  try {
    const candidate = await candidateService.create(supabase, parsed.data);
    revalidatePath('/candidates');
    return { data: candidate };
  } catch (error) {
    if (error instanceof AppError) {
      return { error: { code: error.code, message: error.message } };
    }
    return { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } };
  }
}
```

### Server Action Rules

- Always validate input with Zod
- Always use the server Supabase client (RLS enforced)
- Return structured `{ data }` or `{ error }` — never throw to the client
- Call `revalidatePath` or rely on React Query invalidation for cache updates

## Route Handlers

### Webhook: Make.com

```typescript
// app/api/webhooks/make/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { handleMakeWebhook } from '@/lib/integrations/make/webhook.handler';

export async function POST(request: NextRequest) {
  const signature = request.headers.get('x-make-signature');
  const body = await request.text();

  if (!verifyWebhookSignature(body, signature, process.env.MAKE_WEBHOOK_SECRET!)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  try {
    const payload = JSON.parse(body);
    const supabase = createAdminClient();
    await handleMakeWebhook(supabase, payload);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Make webhook error:', error);
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 });
  }
}
```

### OAuth: Google

```typescript
// app/api/integrations/google/authorize/route.ts
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect('/login');

  const authUrl = buildGoogleAuthUrl({
    clientId: process.env.GOOGLE_CLIENT_ID!,
    redirectUri: process.env.GOOGLE_REDIRECT_URI!,
    scopes: ['drive.file', 'spreadsheets'],
    state: user.id,
  });

  return NextResponse.redirect(authUrl);
}

// app/api/integrations/google/callback/route.ts
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');

  if (!code || !state) {
    return NextResponse.redirect('/integrations?error=missing_params');
  }

  const tokens = await exchangeGoogleCode(code);
  const supabase = createAdminClient();

  await supabase.from('integration_credentials').upsert({
    user_id: state,
    provider: 'google',
    access_token: encrypt(tokens.access_token),
    refresh_token: encrypt(tokens.refresh_token),
    expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
  });

  return NextResponse.redirect('/integrations?success=google');
}
```

### Export: Google Sheets

```typescript
// app/api/export/sheets/route.ts
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { type, filters } = exportSchema.parse(body);

  const credentials = await getIntegrationCredentials(supabase, user.id, 'google');
  if (!credentials) {
    return NextResponse.json({ error: 'Google not connected' }, { status: 400 });
  }

  const data = await statisticsService.getExportData(supabase, type, filters);
  const sheetUrl = await sheetsClient.exportData(credentials, data);

  return NextResponse.json({ data: { url: sheetUrl } });
}
```

## Integration Adapters

### Google Drive

```typescript
// lib/integrations/google/drive.client.ts
export const driveClient = {
  async uploadFile(credentials: IntegrationCredentials, file: Buffer, metadata: DriveFileMetadata) {
    const auth = await getGoogleAuthClient(credentials);
    // Upload to Drive, return file ID and web view link
  },

  async listFiles(credentials: IntegrationCredentials, folderId: string) {
    const auth = await getGoogleAuthClient(credentials);
    // List files in folder
  },

  async getFileUrl(credentials: IntegrationCredentials, fileId: string) {
    // Return web view / download URL
  },
};
```

### Google Sheets

```typescript
// lib/integrations/google/sheets.client.ts
export const sheetsClient = {
  async exportData(credentials: IntegrationCredentials, data: ExportData) {
    const auth = await getGoogleAuthClient(credentials);
    // Create spreadsheet, populate rows, return URL
  },

  async syncCandidates(credentials: IntegrationCredentials, candidates: Candidate[]) {
    // Sync candidate data to a configured sheet
  },
};
```

### Jira

```typescript
// lib/integrations/jira/client.ts
export const jiraClient = {
  async createIssue(credentials: IntegrationCredentials, issue: JiraIssueInput) {
    // POST to Jira REST API
  },

  async linkIssue(credentials: IntegrationCredentials, candidateId: string, issueKey: string) {
    // Store link in candidate_jira_links table
  },

  async getIssuesForCandidate(credentials: IntegrationCredentials, candidateId: string) {
    // Fetch linked issues
  },
};
```

### Make.com

```typescript
// lib/integrations/make/webhook.handler.ts
export async function handleMakeWebhook(
  supabase: SupabaseClient,
  payload: MakeWebhookPayload
) {
  switch (payload.event) {
    case 'candidate.created':
      await candidateService.createFromWebhook(supabase, payload.data);
      break;
    case 'candidate.stage_changed':
      await candidateService.updateStage(supabase, payload.data.id, payload.data.stage);
      break;
    default:
      throw new AppError('UNKNOWN_WEBHOOK_EVENT', `Unknown event: ${payload.event}`);
  }
}
```

## API Error Handling

### Error Classes

```typescript
// lib/errors/app-error.ts
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 400
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super('NOT_FOUND', message, 404);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Access denied') {
    super('FORBIDDEN', message, 403);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, public details?: unknown) {
    super('VALIDATION_ERROR', message, 400);
  }
}
```

### Route Handler Error Wrapper

```typescript
// lib/api/handle-route-error.ts
export function handleRouteError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message, details: error.details } },
      { status: error.statusCode }
    );
  }
  console.error('Unhandled route error:', error);
  return NextResponse.json(
    { error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
    { status: 500 }
  );
}
```

## Validation Schemas

Shared Zod schemas used by both client forms and server actions:

```typescript
// lib/validations/candidate.schema.ts
export const createCandidateSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  vacancyId: z.string().uuid('Invalid vacancy'),
  source: z.enum(['manual', 'import', 'referral', 'webhook']).default('manual'),
  notes: z.string().max(5000).optional(),
});

export const updateCandidateStageSchema = z.object({
  id: z.string().uuid(),
  stage: z.enum(['new', 'screening', 'phone_screen', 'technical', 'onsite', 'offer', 'hired', 'rejected', 'on_hold']),
  reason: z.string().max(500).optional(),
});
```

## Rate Limiting & Security

| Endpoint | Protection |
|----------|-----------|
| All API routes | Session validation |
| Webhooks | Signature verification (HMAC) |
| OAuth callbacks | State parameter validation |
| Export | Role check (Admin/Team Lead) |
| Supabase queries | RLS policies |
| Admin client | Server-side only, never exposed |

## Browser Extension API (`/api/bridge/v1`)

The DEC ONE Bridge extension authenticates with a per-user scoped API key (`Bearer` or `x-api-key`) instead of a browser session. `/api/bridge/*` is exempt from cookie CSRF checks, and CORS allows extension origins. Keys are bound to `auth.principal.actorId` and stop working immediately when Bridge access or the required permission is revoked.

| Endpoint | Purpose | Notes |
|----------|---------|-------|
| `GET /departments` | Active department catalog | Requires `departments:read` |
| `GET /vacancies` | Vacancies available to the key owner | Requires `vacancies:read` |
| `GET /candidates/lookup` | Read-only duplicate check before a save | Reuses `candidates:create` so existing keys keep working; returns a restricted projection for inaccessible matches |
| `POST /candidates` | Create a candidate | Requires `candidates:create`; accepts `resumeFile` alongside the existing candidate fields |

Candidate creation runs through `createPersistedCandidate()` so the authoritative duplicate check applies to direct API callers too. Matching order is exact `profileUrl`, normalized phone, then case-insensitive email, across all bases and archived records. A duplicate returns `409 DUPLICATE_CANDIDATE` with `candidate` and `details.candidate` (including `matchedBy`) so a race with the lookup endpoint cannot lead to a second insert.

`resumeFile` is a bounded `{ fileName, mimeType, dataUrl }` object (`application/pdf`, `.docx` or `text/plain`, max 5 MB decoded). The route decodes and stores it via the local candidate-file store, attaches it as a `CV` document, then screens its text with `extractServerCvText()` and `extractCandidateFieldsFromText()`. `mergeCvFieldsIntoCandidate()` fills only missing notes/description, experience, contacts, city and keywords; it never overrides server-derived vacancy, base, department or recruiter values. Text-layer PDFs, DOCX and TXT are supported; browser-only OCR is intentionally skipped on the server. If screening fails, the document is still attached.

## Related Documents

- Database: [09_Database_Structure.md](./09_Database_Structure.md)
- State management: [07_State_Management.md](./07_State_Management.md)
- Architecture: [02_Project_Architecture.md](./02_Project_Architecture.md)
