import type { SystemErrorItem, TechnicalEvent } from "@/features/tech-admin/types/tech-admin.types";

export const DEMO_SYSTEM_ERRORS: SystemErrorItem[] = [
  {
    id: "err-sheets-timeout",
    timestamp: "2026-07-27T09:12:00.000Z",
    source: "Google Sheets",
    message: "Sync request timed out after 15s.",
  },
  {
    id: "err-jira-auth",
    timestamp: "2026-07-26T18:41:00.000Z",
    source: "Jira",
    message: "OAuth token refresh returned 401.",
  },
];

export const DEMO_TECHNICAL_EVENTS: TechnicalEvent[] = [
  {
    id: "evt-user-created",
    timestamp: "2026-07-27T10:04:00.000Z",
    title: "User account created",
    description: "Super Administrator created a pending recruiter account.",
    severity: "info",
  },
  {
    id: "evt-integration-sync",
    timestamp: "2026-07-27T09:50:00.000Z",
    title: "Google Sheets sync completed",
    description: "124 rows processed, 0 failed.",
    severity: "info",
  },
  {
    id: "evt-webhook-retry",
    timestamp: "2026-07-27T09:12:00.000Z",
    title: "Webhook retry scheduled",
    description: "Make.com callback failed and was queued for retry.",
    severity: "warning",
  },
  {
    id: "evt-jira-auth",
    timestamp: "2026-07-26T18:41:00.000Z",
    title: "Jira authentication failed",
    description: "Connection marked as degraded until credentials are refreshed.",
    severity: "error",
  },
];
