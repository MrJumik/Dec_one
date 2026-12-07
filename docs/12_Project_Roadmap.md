# 12 — Project Roadmap

## Overview

This roadmap defines the phased delivery plan for December One. Each phase builds on the previous, delivering a usable increment. Phases are sequential — do not skip ahead.

**Estimated total timeline**: 16–20 weeks with 1–2 senior developers.

---

## Phase 0: Foundation (Week 1–2)

**Goal**: Project infrastructure, design system, and authentication working end-to-end.

### Deliverables

- [ ] Supabase project setup (staging + production)
- [ ] Database migrations: profiles, teams, auth triggers
- [ ] RLS policies for profiles and teams
- [ ] Supabase client setup (browser, server, admin, middleware)
- [ ] Next.js middleware for auth guards
- [ ] Auth feature: login, forgot password, reset password
- [ ] App shell layout: sidebar, top bar, user menu
- [ ] Root providers: Theme, React Query, Auth
- [ ] Route structure with `(auth)` and `(dashboard)` groups
- [ ] Role-based navigation filtering
- [ ] 404 and unauthorized pages
- [ ] Environment configuration documented

### Exit Criteria

- User can log in, see role-appropriate navigation, and log out
- Unauthenticated users are redirected to login
- Admin, Team Lead, and Recruiter roles see different nav items
- Dark/light mode toggle works

---

## Phase 1: Core CRM — Candidates & Vacancies (Week 3–6)

**Goal**: Primary recruiting workflow — manage candidates through pipeline stages and organize by vacancies.

### 1A: Vacancies (Week 3–4)

- [ ] Database migrations: vacancies, vacancy_recruiters
- [ ] RLS policies for vacancies
- [ ] Vacancy feature module (services, hooks, components)
- [ ] Vacancy list page with filters (status, department)
- [ ] Create/edit vacancy form (Dialog)
- [ ] Vacancy detail page with assigned recruiters and linked candidates
- [ ] Assign recruiters to vacancy
- [ ] Vacancy status management (open, on hold, filled, cancelled)
- [ ] Archive/delete vacancy (Admin only)

### 1B: Candidates (Week 4–6)

- [ ] Database migrations: candidates, candidate_activities, candidate_notes
- [ ] RLS policies for candidates, activities, notes
- [ ] Stage change trigger (auto-log activity)
- [ ] Candidate feature module (services, hooks, components)
- [ ] Candidate list page with search, filters, pagination
- [ ] Create candidate form (Dialog)
- [ ] Candidate profile page with tabs (Overview, Timeline, Notes)
- [ ] Pipeline stage change (dropdown + confirmation)
- [ ] Activity timeline (auto-generated from stage changes + manual entries)
- [ ] Internal notes (add, edit, pin)
- [ ] Assign candidate to vacancy and recruiter
- [ ] Bulk selection and bulk stage change
- [ ] Soft delete (Admin only)

### Exit Criteria

- Recruiter can create candidates, assign to vacancies, move through pipeline
- Team Lead can view all team candidates and reassign
- Admin can view/manage all candidates and vacancies
- All CRUD operations respect RLS policies
- Activity timeline logs all stage changes automatically

---

## Phase 2: Dashboard & Statistics (Week 7–9)

**Goal**: Role-aware dashboards and analytics for data-driven recruiting decisions.

### 2A: Dashboard (Week 7–8)

- [ ] Dashboard feature module
- [ ] Recruiter dashboard: my active candidates, stage breakdown, recent activity
- [ ] Team Lead dashboard: team pipeline summary, recruiter workload, open vacancies
- [ ] Admin dashboard: org-wide KPIs, user activity, system overview
- [ ] KPI cards with trend indicators
- [ ] Recent activity feed component
- [ ] Pipeline summary visualization (stage distribution bar)

### 2B: Statistics (Week 8–9)

- [ ] Statistics feature module
- [ ] Statistics page with date range filter
- [ ] Pipeline funnel chart (candidates per stage)
- [ ] Time-to-hire chart (average days by stage transition)
- [ ] Conversion rate chart (stage-to-stage conversion percentages)
- [ ] Recruiter performance table (candidates processed, hires, avg time)
- [ ] Team-level aggregates (Team Lead view)
- [ ] Individual recruiter view (`/statistics/me`)
- [ ] Recharts integration with design system colors

### Exit Criteria

- Each role sees a relevant dashboard on login
- Statistics accurately reflect pipeline data with date filtering
- Charts render correctly in light and dark mode

---

## Phase 3: Settings & Team Management (Week 10–11)

**Goal**: User profile management, team administration, and organization configuration.

### Deliverables

- [ ] Settings feature module
- [ ] Profile settings: name, avatar, phone, notification preferences
- [ ] Team management page (Admin/Team Lead): view members, invite users
- [ ] User invitation flow (Supabase Auth invite)
- [ ] Role assignment (Admin only)
- [ ] Organization settings (Admin): org name, default pipeline stages, timezone
- [ ] Database migration: organization_settings
- [ ] Notification preferences storage
- [ ] Password change functionality

### Exit Criteria

- Admin can invite users, assign roles, and configure org settings
- Team Lead can view team members
- All users can update their profile

---

## Phase 4: Integrations (Week 12–15)

**Goal**: Connect external services for document management, reporting, and workflow automation.

### 4A: Google Integration (Week 12–13)

- [ ] Integration adapter: Google OAuth flow
- [ ] Database migration: integration_credentials
- [ ] Integrations feature module (UI + services)
- [ ] Integrations page: connect/disconnect Google
- [ ] Google Drive: upload candidate documents, list/view files
- [ ] Google Drive: Documents tab on candidate profile
- [ ] Database migration: candidate_documents
- [ ] Google Sheets: export statistics data to spreadsheet
- [ ] Export API route (`/api/export/sheets`)

### 4B: Jira Integration (Week 13–14)

- [ ] Integration adapter: Jira OAuth flow
- [ ] Jira: connect/disconnect on integrations page
- [ ] Jira: create issue from candidate profile
- [ ] Jira: link existing issue to candidate
- [ ] Jira: display linked issues on candidate profile
- [ ] Database migration: candidate_jira_links
- [ ] Jira webhook handler (`/api/webhooks/jira`)

### 4C: Make.com Automation (Week 14–15)

- [ ] Make.com webhook handler (`/api/webhooks/make`)
- [ ] Webhook signature verification
- [ ] Handle events: candidate.created, candidate.stage_changed
- [ ] Outbound webhook triggers (notify Make.com on key events)
- [ ] Integration status monitoring on Admin dashboard

### Exit Criteria

- Admin can connect Google and Jira via OAuth
- Recruiters can upload/view documents on candidate profiles
- Team Lead can export statistics to Google Sheets
- Make.com automations receive webhook events
- All integration credentials encrypted at rest

---

## Phase 5: Polish & Production (Week 16–18)

**Goal**: Production readiness — performance, realtime, testing, and deployment.

### Deliverables

- [ ] Supabase Realtime subscriptions for candidate updates
- [ ] Optimistic updates for stage changes
- [ ] Global search (candidates + vacancies)
- [ ] Keyboard shortcuts (navigation, actions)
- [ ] Responsive mobile layout (sidebar → sheet, table → cards)
- [ ] Loading skeleton components for all pages
- [ ] Error boundary components
- [ ] Server-side prefetching for key pages
- [ ] Performance audit: Lighthouse, bundle analysis
- [ ] Unit tests for all services
- [ ] E2E tests for critical flows (login, create candidate, change stage)
- [ ] Staging environment deployment (Vercel + Supabase)
- [ ] Production deployment with monitoring
- [ ] Seed data script for development

### Exit Criteria

- Lighthouse performance score ≥ 90 on desktop
- All critical paths have E2E test coverage
- Realtime updates work for candidate stage changes
- Application deployed to production URL
- No P0/P1 bugs in staging

---

## Phase 6: Enhancements (Week 19+)

**Goal**: Post-launch improvements based on user feedback. Priority determined by usage data.

### Planned Enhancements

| Feature | Priority | Description |
|---------|----------|-------------|
| Candidate import (CSV) | High | Bulk import candidates from CSV file |
| Email templates | High | Predefined email templates for candidate communication |
| Interview scheduling | Medium | Calendar integration for scheduling interviews |
| Custom pipeline stages | Medium | Per-vacancy customizable pipeline stages |
| Advanced permissions | Medium | Granular permissions beyond three roles |
| Candidate portal | Low | External-facing status page for candidates |
| AI resume parsing | Low | Extract skills/experience from uploaded resumes |
| Slack notifications | Low | Pipeline updates posted to Slack channels |
| Audit log | Medium | Full admin audit trail of all system changes |
| Data export (CSV/PDF) | Medium | Export candidates and reports in multiple formats |

---

## Milestone Summary

| Milestone | Phase | Week | Key Deliverable |
|-----------|-------|------|----------------|
| M0: Foundation | 0 | 2 | Auth + app shell working |
| M1: Core CRM | 1 | 6 | Candidates + vacancies CRUD with pipeline |
| M2: Analytics | 2 | 9 | Dashboards + statistics |
| M3: Admin | 3 | 11 | Settings + team management |
| M4: Integrations | 4 | 15 | Google + Jira + Make.com connected |
| M5: Production | 5 | 18 | Tested, deployed, performant |
| M6: Enhancements | 6 | 19+ | User-driven improvements |

---

## Technical Debt Tracking

Maintain a `TECH_DEBT.md` (when needed) for items deferred during development:

- Known shortcuts taken and their remediation plan
- Performance optimizations deferred
- Test coverage gaps
- Documentation updates needed

Review technical debt at the start of each phase.

---

## Decision Log

Significant architectural decisions should be recorded here as they are made during development:

| Date | Decision | Rationale | Alternatives Considered |
|------|----------|-----------|------------------------|
| 2026-01 | Feature-based architecture | Scales with team size, clear ownership | Layer-based (components/hooks/services globally) |
| 2026-01 | Supabase for backend | Integrated auth + DB + RLS + realtime | Firebase, custom Postgres + Auth.js |
| 2026-01 | React Query over SWR | Better devtools, mutation support, larger ecosystem | SWR, Apollo |
| 2026-01 | Zustand over Redux | Minimal boilerplate for UI state | Redux Toolkit, Jotai |
| 2026-01 | shadcn/ui over MUI | Owns the code, Tailwind-native, lighter | Material UI, Chakra UI |
| 2026-01 | Desktop-first responsive | Primary users are recruiters at desks | Mobile-first |

---

## Related Documents

- Project overview: [01_Project_Overview.md](./01_Project_Overview.md)
- Architecture: [02_Project_Architecture.md](./02_Project_Architecture.md)
- Database: [09_Database_Structure.md](./09_Database_Structure.md)
- Agent guide: [AGENTS.md](../AGENTS.md)
