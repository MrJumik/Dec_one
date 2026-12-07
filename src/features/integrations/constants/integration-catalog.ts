import {
  CloudIcon,
  KanbanSquareIcon,
  PlugIcon,
  SheetIcon,
  UsersIcon,
} from "lucide-react";

import type { IntegrationCatalogItem, IntegrationRecord } from "@/features/integrations/types/integration.types";
import { DEFAULT_INTEGRATION_SETTINGS } from "@/features/integrations/types/integration.types";

export const INTEGRATION_CATALOG: IntegrationCatalogItem[] = [
  {
    id: "google-sheets",
    nameKey: "googleSheets.name",
    descriptionKey: "googleSheets.description",
    categoryKey: "googleSheets.category",
    icon: SheetIcon,
    accentClass: "bg-success/15 text-success",
    available: true,
  },
  {
    id: "google-drive",
    nameKey: "googleDrive.name",
    descriptionKey: "googleDrive.description",
    categoryKey: "googleDrive.category",
    icon: CloudIcon,
    accentClass: "bg-info/15 text-info",
    available: true,
  },
  {
    id: "jira",
    nameKey: "jira.name",
    descriptionKey: "jira.description",
    categoryKey: "jira.category",
    icon: KanbanSquareIcon,
    accentClass: "bg-primary/15 text-primary",
    available: true,
  },
  {
    id: "cleverstaff",
    nameKey: "cleverstaff.name",
    descriptionKey: "cleverstaff.description",
    categoryKey: "cleverstaff.category",
    icon: UsersIcon,
    accentClass: "bg-warning/15 text-warning",
    available: true,
  },
  {
    id: "future-apis",
    nameKey: "futureApis.name",
    descriptionKey: "futureApis.description",
    categoryKey: "futureApis.category",
    icon: PlugIcon,
    accentClass: "bg-muted text-muted-foreground",
    available: false,
  },
];

const minutesAgo = (minutes: number): string =>
  new Date(Date.now() - minutes * 60_000).toISOString();

export const INITIAL_INTEGRATION_RECORDS: IntegrationRecord[] = [
  {
    id: "google-sheets",
    status: "connected",
    syncType: "automatic",
    lastSyncAt: minutesAgo(10),
    settings: {
      ...DEFAULT_INTEGRATION_SETTINGS,
      accountLabel: "recruitment@december-one.ua",
      spreadsheetId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms",
      worksheetName: "Recruitment Pipeline",
      headerRow: 1,
      autoSync: true,
      syncIntervalMinutes: 60,
    },
  },
  {
    id: "google-drive",
    status: "connected",
    syncType: "automatic",
    lastSyncAt: minutesAgo(8),
    settings: {
      ...DEFAULT_INTEGRATION_SETTINGS,
      accountLabel: "recruitment@december-one.ua",
      folderId: "candidate-documents-root",
    },
  },
  {
    id: "jira",
    status: "connected",
    syncType: "manual",
    lastSyncAt: minutesAgo(72),
    settings: {
      ...DEFAULT_INTEGRATION_SETTINGS,
      accountLabel: "december-one.atlassian.net",
      projectKey: "REC",
      webhookUrl: "https://hooks.example.com/jira/recruitment",
    },
  },
  {
    id: "cleverstaff",
    status: "disconnected",
    syncType: "manual",
    lastSyncAt: null,
    settings: { ...DEFAULT_INTEGRATION_SETTINGS },
  },
  {
    id: "future-apis",
    status: "disconnected",
    syncType: "manual",
    lastSyncAt: null,
    settings: { ...DEFAULT_INTEGRATION_SETTINGS },
  },
];

export const INITIAL_SYNC_LOG = [
  {
    id: "log-1",
    integrationId: "google-sheets" as const,
    timestamp: minutesAgo(10),
    status: "success" as const,
    message: "Exported 24 candidate rows to recruitment pipeline sheet.",
    imported: 24,
    duplicates: 3,
    errors: 0,
  },
  {
    id: "log-2",
    integrationId: "google-drive" as const,
    timestamp: minutesAgo(8),
    status: "success" as const,
    message: "Synced 6 new document folders for active candidates.",
  },
  {
    id: "log-3",
    integrationId: "jira" as const,
    timestamp: minutesAgo(72),
    status: "success" as const,
    message: "Created security check ticket REC-1842.",
  },
  {
    id: "log-4",
    integrationId: "google-sheets" as const,
    timestamp: minutesAgo(180),
    status: "failed" as const,
    message: "Sheet quota exceeded — retry scheduled.",
    imported: 0,
    duplicates: 0,
    errors: 1,
  },
  {
    id: "log-5",
    integrationId: "google-sheets" as const,
    timestamp: minutesAgo(1440),
    status: "success" as const,
    message: "Scheduled auto-sync completed.",
    imported: 18,
    duplicates: 2,
    errors: 0,
  },
  {
    id: "log-6",
    integrationId: "google-sheets" as const,
    timestamp: minutesAgo(2880),
    status: "success" as const,
    message: "Manual sync completed.",
    imported: 31,
    duplicates: 5,
    errors: 1,
  },
];
