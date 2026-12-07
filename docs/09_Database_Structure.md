# 09 — Database Structure

## Overview

December One uses **Supabase (PostgreSQL)** as its primary data store with **Row Level Security (RLS)** for authorization. All tables live in the `public` schema. TypeScript types are generated from the schema and stored in `src/types/database.types.ts`.

## Entity Relationship Diagram

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────┐
│   profiles   │       │    candidates     │       │  vacancies   │
│──────────────│       │──────────────────│       │──────────────│
│ id (PK, FK)  │◄──┐   │ id (PK)          │   ┌──►│ id (PK)      │
│ email        │   │   │ first_name       │   │   │ title        │
│ full_name    │   │   │ last_name        │   │   │ description  │
│ role         │   │   │ email            │   │   │ status       │
│ team_id (FK) │───┼──►│ stage            │   │   │ department   │
│ avatar_url   │   │   │ vacancy_id (FK)  │───┘   │ created_by   │
│ created_at   │   │   │ recruiter_id(FK) │───────│ assigned_tl  │
└──────┬───────┘   │   │ source           │       │ created_at   │
       │           │   │ phone            │       └──────┬───────┘
       │           │   │ created_at       │              │
       ▼           │   │ updated_at       │              │
┌──────────────┐   │   └────────┬─────────┘              │
│    teams     │   │            │                        │
│──────────────│   │            │                        ▼
│ id (PK)      │◄──┘            │              ┌──────────────────┐
│ name         │                │              │ vacancy_recruiters│
│ lead_id (FK) │                │              │──────────────────│
│ created_at   │                │              │ vacancy_id (FK)  │
└──────────────┘                │              │ recruiter_id (FK)│
                                │              └──────────────────┘
                    ┌───────────┼───────────┐
                    ▼           ▼           ▼
          ┌─────────────┐ ┌──────────┐ ┌────────────────┐
          │  activities  │ │  notes   │ │  documents     │
          │─────────────│ │──────────│ │────────────────│
          │ id (PK)     │ │ id (PK)  │ │ id (PK)        │
          │ candidate_id│ │candidate │ │ candidate_id   │
          │ type        │ │ author_id│ │ file_name      │
          │ description │ │ content  │ │ drive_file_id  │
          │ metadata    │ │ created  │ │ uploaded_by    │
          │ actor_id    │ └──────────┘ │ created_at     │
          │ created_at  │              └────────────────┘
          └─────────────┘
                                │
                    ┌───────────┼───────────────┐
                    ▼                           ▼
          ┌──────────────────┐     ┌─────────────────────┐
          │ integration_creds │     │ candidate_jira_links│
          │──────────────────│     │─────────────────────│
          │ id (PK)          │     │ candidate_id (FK)   │
          │ user_id (FK)     │     │ jira_issue_key      │
          │ provider         │     │ jira_issue_url      │
          │ access_token     │     │ created_at          │
          │ refresh_token    │     └─────────────────────┘
          │ expires_at       │
          └──────────────────┘
```

## Tables

### profiles

Extends Supabase Auth users with application-specific data.

```sql
CREATE TABLE profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL UNIQUE,
  full_name   TEXT NOT NULL,
  role        TEXT NOT NULL DEFAULT 'recruiter'
              CHECK (role IN ('admin', 'team_lead', 'recruiter')),
  team_id     UUID REFERENCES teams(id) ON DELETE SET NULL,
  avatar_url  TEXT,
  phone       TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_team ON profiles(team_id);
CREATE INDEX idx_profiles_role ON profiles(role);
```

### teams

Organizational units grouping recruiters under a team lead.

```sql
CREATE TABLE teams (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  lead_id     UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### candidates

Core entity — a person in the hiring pipeline.

```sql
CREATE TABLE candidates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name      TEXT NOT NULL,
  last_name       TEXT NOT NULL,
  email           TEXT NOT NULL,
  phone           TEXT,
  stage           TEXT NOT NULL DEFAULT 'new'
                  CHECK (stage IN (
                    'new', 'screening', 'phone_screen', 'technical',
                    'onsite', 'offer', 'hired', 'rejected', 'on_hold'
                  )),
  vacancy_id      UUID REFERENCES vacancies(id) ON DELETE SET NULL,
  recruiter_id    UUID REFERENCES profiles(id) ON DELETE SET NULL,
  source          TEXT NOT NULL DEFAULT 'manual'
                  CHECK (source IN ('manual', 'import', 'referral', 'webhook', 'linkedin')),
  linkedin_url    TEXT,
  resume_url      TEXT,
  salary_expectation DECIMAL(12, 2),
  notice_period   TEXT,
  location        TEXT,
  tags            TEXT[] DEFAULT '{}',
  is_deleted      BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_candidates_stage ON candidates(stage);
CREATE INDEX idx_candidates_vacancy ON candidates(vacancy_id);
CREATE INDEX idx_candidates_recruiter ON candidates(recruiter_id);
CREATE INDEX idx_candidates_email ON candidates(email);
CREATE INDEX idx_candidates_updated ON candidates(updated_at DESC);
CREATE INDEX idx_candidates_search ON candidates
  USING gin(to_tsvector('english', first_name || ' ' || last_name || ' ' || email));
```

### vacancies

Job openings being recruited for.

```sql
CREATE TABLE vacancies (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           TEXT NOT NULL,
  description     TEXT,
  department      TEXT,
  location        TEXT,
  employment_type TEXT DEFAULT 'full_time'
                  CHECK (employment_type IN ('full_time', 'part_time', 'contract', 'internship')),
  status          TEXT NOT NULL DEFAULT 'open'
                  CHECK (status IN ('open', 'on_hold', 'filled', 'cancelled')),
  salary_min      DECIMAL(12, 2),
  salary_max      DECIMAL(12, 2),
  salary_currency TEXT DEFAULT 'USD',
  headcount       INT NOT NULL DEFAULT 1,
  created_by      UUID NOT NULL REFERENCES profiles(id),
  assigned_tl     UUID REFERENCES profiles(id),
  pipeline_stages TEXT[] DEFAULT ARRAY[
                    'new', 'screening', 'phone_screen', 'technical',
                    'onsite', 'offer', 'hired', 'rejected', 'on_hold'
                  ],
  closes_at       TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_vacancies_status ON vacancies(status);
CREATE INDEX idx_vacancies_created_by ON vacancies(created_by);
```

### vacancy_recruiters

Many-to-many: recruiters assigned to vacancies.

```sql
CREATE TABLE vacancy_recruiters (
  vacancy_id    UUID NOT NULL REFERENCES vacancies(id) ON DELETE CASCADE,
  recruiter_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  assigned_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (vacancy_id, recruiter_id)
);
```

### candidate_activities

Audit trail of all candidate events.

```sql
CREATE TABLE candidate_activities (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id    UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  type            TEXT NOT NULL
                  CHECK (type IN (
                    'stage_change', 'note_added', 'document_uploaded',
                    'email_sent', 'assigned', 'created', 'updated',
                    'jira_linked', 'interview_scheduled'
                  )),
  description     TEXT NOT NULL,
  metadata        JSONB DEFAULT '{}',
  actor_id        UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_activities_candidate ON candidate_activities(candidate_id, created_at DESC);
CREATE INDEX idx_activities_type ON candidate_activities(type);
```

### candidate_notes

Internal notes on candidates.

```sql
CREATE TABLE candidate_notes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id    UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  author_id       UUID NOT NULL REFERENCES profiles(id),
  content         TEXT NOT NULL,
  is_pinned       BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notes_candidate ON candidate_notes(candidate_id, created_at DESC);
```

### candidate_documents

Metadata for files stored in Google Drive.

```sql
CREATE TABLE candidate_documents (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id    UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  file_name       TEXT NOT NULL,
  file_type       TEXT,
  file_size       BIGINT,
  drive_file_id   TEXT NOT NULL,
  drive_file_url  TEXT,
  uploaded_by     UUID NOT NULL REFERENCES profiles(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_documents_candidate ON candidate_documents(candidate_id);
```

### integration_credentials

Encrypted OAuth tokens for external services.

```sql
CREATE TABLE integration_credentials (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider        TEXT NOT NULL CHECK (provider IN ('google', 'jira')),
  access_token    TEXT NOT NULL,  -- encrypted at application level
  refresh_token   TEXT,           -- encrypted at application level
  token_type      TEXT DEFAULT 'Bearer',
  scopes          TEXT[],
  expires_at      TIMESTAMPTZ,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider)
);
```

### candidate_jira_links

Links between candidates and Jira issues.

```sql
CREATE TABLE candidate_jira_links (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id    UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  jira_issue_key  TEXT NOT NULL,
  jira_issue_url  TEXT NOT NULL,
  jira_issue_summary TEXT,
  created_by      UUID NOT NULL REFERENCES profiles(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (candidate_id, jira_issue_key)
);
```

### organization_settings

Singleton table for org-wide configuration.

```sql
CREATE TABLE organization_settings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL DEFAULT 'December One',
  logo_url        TEXT,
  default_pipeline_stages TEXT[] DEFAULT ARRAY[
                    'new', 'screening', 'phone_screen', 'technical',
                    'onsite', 'offer', 'hired', 'rejected', 'on_hold'
                  ],
  timezone        TEXT DEFAULT 'UTC',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

## Row Level Security Policies

RLS is enabled on all tables. The service role key bypasses RLS (used only server-side for webhooks).

### Helper Functions

```sql
-- Get current user's role
CREATE OR REPLACE FUNCTION auth.user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Get current user's team
CREATE OR REPLACE FUNCTION auth.user_team_id()
RETURNS UUID AS $$
  SELECT team_id FROM profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Check if user is admin
CREATE OR REPLACE FUNCTION auth.is_admin()
RETURNS BOOLEAN AS $$
  SELECT auth.user_role() = 'admin'
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Check if user is team lead
CREATE OR REPLACE FUNCTION auth.is_team_lead()
RETURNS BOOLEAN AS $$
  SELECT auth.user_role() = 'team_lead'
$$ LANGUAGE sql SECURITY DEFINER STABLE;
```

### Candidates Policies

```sql
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

-- Admin: full access
CREATE POLICY "admin_all_candidates" ON candidates
  FOR ALL USING (auth.is_admin());

-- Team Lead: candidates in their team
CREATE POLICY "team_lead_team_candidates" ON candidates
  FOR SELECT USING (
    auth.is_team_lead() AND
    recruiter_id IN (
      SELECT id FROM profiles WHERE team_id = auth.user_team_id()
    )
  );

-- Recruiter: only assigned candidates
CREATE POLICY "recruiter_assigned_candidates" ON candidates
  FOR SELECT USING (recruiter_id = auth.uid());

-- Recruiter: update assigned candidates
CREATE POLICY "recruiter_update_assigned" ON candidates
  FOR UPDATE USING (recruiter_id = auth.uid());

-- All authenticated: create candidates
CREATE POLICY "authenticated_create_candidates" ON candidates
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
```

### Vacancies Policies

```sql
ALTER TABLE vacancies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_all_vacancies" ON vacancies
  FOR ALL USING (auth.is_admin());

CREATE POLICY "team_lead_vacancies" ON vacancies
  FOR ALL USING (
    auth.is_team_lead() AND
    (assigned_tl = auth.uid() OR created_by = auth.uid())
  );

CREATE POLICY "recruiter_view_assigned_vacancies" ON vacancies
  FOR SELECT USING (
    id IN (SELECT vacancy_id FROM vacancy_recruiters WHERE recruiter_id = auth.uid())
  );
```

### Profiles Policies

```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_read_own_profile" ON profiles
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "admin_all_profiles" ON profiles
  FOR ALL USING (auth.is_admin());

CREATE POLICY "team_lead_read_team" ON profiles
  FOR SELECT USING (
    auth.is_team_lead() AND team_id = auth.user_team_id()
  );

CREATE POLICY "users_update_own_profile" ON profiles
  FOR UPDATE USING (id = auth.uid());
```

## Triggers

### Auto-update `updated_at`

```sql
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
CREATE TRIGGER set_updated_at BEFORE UPDATE ON candidates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON vacancies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

### Auto-create profile on signup

```sql
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'recruiter')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

### Log stage changes

```sql
CREATE OR REPLACE FUNCTION log_stage_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.stage IS DISTINCT FROM NEW.stage THEN
    INSERT INTO candidate_activities (candidate_id, type, description, metadata, actor_id)
    VALUES (
      NEW.id,
      'stage_change',
      'Stage changed from ' || OLD.stage || ' to ' || NEW.stage,
      jsonb_build_object('from', OLD.stage, 'to', NEW.stage),
      auth.uid()
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_candidate_stage_change
  AFTER UPDATE ON candidates
  FOR EACH ROW EXECUTE FUNCTION log_stage_change();
```

## Migrations

Migration files live in `supabase/migrations/` with timestamp prefixes:

```
supabase/migrations/
├── 20260101000001_create_teams_and_profiles.sql
├── 20260101000002_create_vacancies.sql
├── 20260101000003_create_candidates.sql
├── 20260101000004_create_activities_and_notes.sql
├── 20260101000005_create_documents_and_integrations.sql
├── 20260101000006_create_rls_policies.sql
├── 20260101000007_create_triggers.sql
└── 20260101000008_create_organization_settings.sql
```

### Migration Rules

- One logical change per migration file
- Always include both UP and rollback comments
- Test RLS policies after every migration
- Regenerate TypeScript types after schema changes

## Type Generation

```bash
npx supabase gen types typescript --project-id <project-id> > src/types/database.types.ts
```

Usage:

```typescript
import type { Database } from '@/types/database.types';

type CandidateRow = Database['public']['Tables']['candidates']['Row'];
type CandidateInsert = Database['public']['Tables']['candidates']['Insert'];
type CandidateUpdate = Database['public']['Tables']['candidates']['Update'];
```

## Seed Data

Development seed (`supabase/seed.sql`) includes:
- 1 admin user, 1 team lead, 3 recruiters
- 1 team with all recruiters
- 5 vacancies in various statuses
- 20 candidates across pipeline stages
- Sample activities and notes

## Related Documents

- API architecture: [08_API_Architecture.md](./08_API_Architecture.md)
- Architecture: [02_Project_Architecture.md](./02_Project_Architecture.md)
- Project overview: [01_Project_Overview.md](./01_Project_Overview.md)
