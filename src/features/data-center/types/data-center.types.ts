import type { LucideIcon } from "lucide-react";

export type ImportSourceId =
  | "google-forms"
  | "google-sheets"
  | "csv-import"
  | "excel-import";

export type ExportDestinationId = "google-sheets" | "csv-export" | "excel-export";

export type DataCenterConnectionStatus = "connected" | "disconnected";

export type DataCenterLogStatus = "success" | "failed" | "warning" | "pending";

export type DataCenterLogSource =
  | ImportSourceId
  | ExportDestinationId
  | "synchronization";

export interface ImportSourceCatalogItem {
  id: ImportSourceId;
  nameKey: string;
  descriptionKey: string;
  icon: LucideIcon;
  accentClass: string;
  openHref?: string;
}

export interface ImportSourceRecord {
  id: ImportSourceId;
  status: DataCenterConnectionStatus;
  lastImportAt: string | null;
  importedRecords: number;
  errors: number;
}

export interface ImportSourceViewModel extends ImportSourceCatalogItem {
  status: DataCenterConnectionStatus;
  lastImportAt: string | null;
  importedRecords: number;
  errors: number;
}

export interface ExportDestinationCatalogItem {
  id: ExportDestinationId;
  nameKey: string;
  descriptionKey: string;
  icon: LucideIcon;
  accentClass: string;
}

export interface ExportDestinationRecord {
  id: ExportDestinationId;
  status: DataCenterConnectionStatus;
  lastExportAt: string | null;
  exportedRecords: number;
}

export interface ExportDestinationViewModel extends ExportDestinationCatalogItem {
  status: DataCenterConnectionStatus;
  lastExportAt: string | null;
  exportedRecords: number;
}

export interface SyncOverviewMetrics {
  recentSyncs: number;
  pendingImports: number;
  duplicates: number;
  errors: number;
  successRate: number;
}

export interface DataCenterLogEntry {
  id: string;
  timestamp: string;
  source: DataCenterLogSource;
  actionKey: string;
  status: DataCenterLogStatus;
}

export type DataCenterTab = "imports" | "exports" | "synchronization" | "logs";
