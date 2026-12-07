import type { LucideIcon } from "lucide-react";

import type { IntegrationProviderId } from "@/lib/integrations/types";

export type IntegrationId = IntegrationProviderId;

export type IntegrationConnectionStatus = "connected" | "disconnected";

export type IntegrationSyncType = "manual" | "automatic";

export interface IntegrationCatalogItem {
  id: IntegrationId;
  nameKey: string;
  descriptionKey: string;
  categoryKey: string;
  icon: LucideIcon;
  accentClass: string;
  available: boolean;
}

export interface IntegrationSettings {
  syncEnabled: boolean;
  notifyOnFailure: boolean;
  accountLabel: string;
  webhookUrl: string;
  projectKey: string;
  spreadsheetId: string;
  folderId: string;
  worksheetName: string;
  headerRow: number;
  autoSync: boolean;
  syncIntervalMinutes: number;
  spreadsheetTitle: string;
  connectedSheetName: string;
  sheetRowCount: number;
}

export interface IntegrationRecord {
  id: IntegrationId;
  status: IntegrationConnectionStatus;
  syncType: IntegrationSyncType;
  lastSyncAt: string | null;
  settings: IntegrationSettings;
}

export interface IntegrationViewModel extends IntegrationCatalogItem {
  status: IntegrationConnectionStatus;
  syncType: IntegrationSyncType;
  lastSyncAt: string | null;
  settings: IntegrationSettings;
}

export interface IntegrationSyncLogEntry {
  id: string;
  integrationId: IntegrationId;
  timestamp: string;
  status: "success" | "failed";
  message: string;
  imported?: number;
  duplicates?: number;
  errors?: number;
}

export const DEFAULT_INTEGRATION_SETTINGS: IntegrationSettings = {
  syncEnabled: true,
  notifyOnFailure: true,
  accountLabel: "",
  webhookUrl: "",
  projectKey: "",
  spreadsheetId: "",
  folderId: "",
  worksheetName: "Candidates",
  headerRow: 1,
  autoSync: true,
  syncIntervalMinutes: 60,
  spreadsheetTitle: "",
  connectedSheetName: "",
  sheetRowCount: 0,
};
