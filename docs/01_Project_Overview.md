# 01 — Project Overview

## Vision

**December One** is an internal Applicant Tracking System (ATS) and Recruitment CRM designed for professional recruiting teams. It centralizes candidate management, vacancy tracking, team collaboration, performance analytics, and third-party tool integrations into a single, cohesive platform.

The product goal is to replace fragmented spreadsheets, email threads, and disconnected tools with a structured, auditable recruiting workflow that scales from a team of three recruiters to an organization of fifty.

## Problem Statement

Recruiting teams typically struggle with:

- **Scattered candidate data** across email, Drive folders, and spreadsheets
- **No single pipeline view** — status updates live in people's heads or Slack messages
- **Manual reporting** — team leads spend hours compiling hiring metrics
- **Integration gaps** — Jira tickets, Google Sheets trackers, and CRM data don't sync
- **Inconsistent process** — each recruiter runs their own workflow

December One solves these by providing a unified platform with role-based access, structured pipelines, automated integrations, and real-time analytics.

## Target Users (Personas)

### Admin — "Alex"

- **Role**: System administrator, HR operations lead
- **Goals**: Manage users, configure integrations, oversee org-wide data, ensure compliance
- **Needs**: User management, role assignment, integration credentials, audit logs, org settings
- **Frequency**: Daily check-ins, weekly configuration changes

### Team Lead — "Jordan"

- **Role**: Recruiting team manager
- **Goals**: Monitor team pipeline health, assign vacancies, review performance, unblock recruiters
- **Needs**: Team dashboard, aggregate statistics, vacancy assignment, candidate reassignment, pipeline overview
- **Frequency**: Multiple times daily

### Recruiter — "Sam"

- **Role**: Individual contributor recruiter
- **Goals**: Manage assigned candidates, move them through pipeline stages, hit hiring targets
- **Needs**: Candidate list with filters, profile view, notes, document access, vacancy context
- **Frequency**: All day, primary user

## Core Modules

### 1. Authentication

Email/password authentication via Supabase Auth. Session management with JWT. Role resolution on login. Password reset flow. Protected route middleware.

### 2. Dashboard

Role-aware landing page after login:
- **Recruiter**: My active candidates, upcoming tasks, recent activity
- **Team Lead**: Team pipeline summary, recruiter workload, open vacancies
- **Admin**: System health, user activity, integration status

### 3. Candidates

The primary working module. List view with search, filters (status, vacancy, recruiter, date range), sorting, pagination, and bulk actions. Supports creating, importing, and assigning candidates.

### 4. Candidate Profile

Detailed single-candidate view:
- Personal information and contact details
- Current pipeline stage and history
- Assigned vacancy and recruiter
- Activity timeline (stage changes, notes, emails)
- Documents (via Google Drive integration)
- Internal notes and tags
- Related Jira issues (via integration)

### 5. Statistics

Analytics and reporting:
- Individual recruiter metrics (candidates processed, time-to-hire, conversion rates)
- Team-level aggregates
- Vacancy fill rates
- Pipeline funnel visualization
- Date range filtering
- Export to Google Sheets

### 6. Vacancies

Job opening management:
- Create/edit/archive vacancies
- Define pipeline stages per vacancy
- Assign recruiters
- Link candidates to vacancies
- Track vacancy status (open, on hold, filled, cancelled)

### 7. Integrations

External service connections:
- **Google Drive** — store/retrieve candidate documents
- **Google Sheets** — export reports and sync data
- **Jira** — create/link issues for hiring tasks
- **Make.com** — webhook automation for external workflows

### 8. Settings

User and organization configuration:
- Profile (name, avatar, notification preferences)
- Team management (Admin/Team Lead)
- Organization settings (Admin)
- Integration credentials and OAuth connections
- Pipeline stage templates

## User Roles & Permissions Matrix

| Action | Admin | Team Lead | Recruiter |
|--------|:-----:|:---------:|:---------:|
| View all candidates | ✅ | ✅ (team) | ❌ (assigned only) |
| Create candidate | ✅ | ✅ | ✅ |
| Edit any candidate | ✅ | ✅ (team) | ❌ (assigned only) |
| Delete candidate | ✅ | ❌ | ❌ |
| Manage vacancies | ✅ | ✅ | ❌ (view assigned) |
| View all statistics | ✅ | ✅ (team) | ❌ (own only) |
| Manage users/roles | ✅ | ❌ | ❌ |
| Configure integrations | ✅ | ❌ | ❌ |
| Org settings | ✅ | ❌ | ❌ |
| Reassign candidates | ✅ | ✅ | ❌ |

"Team" scope means resources assigned to recruiters within the team lead's team.

## Tech Stack Summary

| Category | Choice | Rationale |
|----------|--------|-----------|
| Framework | Next.js 15 | App Router, RSC, server actions, mature ecosystem |
| Language | TypeScript | Type safety for complex domain models |
| Styling | TailwindCSS 4 | Utility-first, design token integration |
| Components | shadcn/ui | Accessible, customizable, owns the code |
| Animation | Framer Motion | Declarative, performant UI transitions |
| Server State | React Query v5 | Caching, invalidation, optimistic updates |
| Client State | Zustand | Lightweight UI state without boilerplate |
| Database | Supabase (PostgreSQL) | Managed Postgres, RLS, realtime, auth |
| Auth | Supabase Auth | Integrated with database RLS |
| Storage | Supabase Storage | Resume/document uploads |
| Forms | React Hook Form + Zod | Performant forms with schema validation |
| Tables | TanStack Table | Headless, composable data tables |
| Charts | Recharts | React-native chart components |
| Icons | Lucide React | Consistent icon set matching shadcn |

## Glossary

| Term | Definition |
|------|-----------|
| **Candidate** | A person being tracked through the hiring process |
| **Vacancy** | An open job position being recruited for |
| **Pipeline Stage** | A step in the hiring process (e.g., Screening, Interview, Offer) |
| **Pipeline** | The ordered sequence of stages for a vacancy |
| **Assignment** | Link between a recruiter and a candidate or vacancy |
| **Activity** | Any auditable event (stage change, note, document upload) |
| **Integration** | External service connection (Google, Jira, Make.com) |
| **RLS** | Row Level Security — Supabase database-level access control |

## Candidate Pipeline Stages (Default)

| Stage | Description |
|-------|-------------|
| `new` | Just added, not yet reviewed |
| `screening` | Initial review of CV/application |
| `phone_screen` | Phone or video screening call |
| `technical` | Technical assessment or interview |
| `onsite` | On-site or final round interview |
| `offer` | Offer extended |
| `hired` | Offer accepted, hiring complete |
| `rejected` | Removed from pipeline |
| `on_hold` | Paused temporarily |

Stages are configurable per vacancy but these defaults apply org-wide.

## Success Criteria

### MVP (Phase 1)
- Auth with role-based access
- CRUD candidates with pipeline stages
- Vacancy management with assignments
- Basic dashboard per role
- Candidate profile with notes and timeline

### V1 (Phase 2)
- Statistics module with charts
- Google Drive document integration
- Google Sheets export
- Advanced filtering and bulk actions

### V2 (Phase 3)
- Jira integration
- Make.com webhook automations
- Real-time updates via Supabase Realtime
- Notification system

## Non-Functional Requirements

| Requirement | Target |
|------------|--------|
| Page load (LCP) | < 2.5s on desktop |
| API response | < 500ms for list queries |
| Uptime | 99.9% (Supabase + Vercel SLA) |
| Concurrent users | 50+ without degradation |
| Data retention | Indefinite with soft-delete |
| Browser support | Chrome, Firefox, Safari, Edge (latest 2 versions) |
| Mobile | Responsive but desktop-primary |

## Related Documents

- Architecture: [02_Project_Architecture.md](./02_Project_Architecture.md)
- Folder structure: [03_Folder_Structure.md](./03_Folder_Structure.md)
- Roadmap: [12_Project_Roadmap.md](./12_Project_Roadmap.md)
