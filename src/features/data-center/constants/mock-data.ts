import type {
  DataCenterLogEntry,
  ExportDestinationRecord,
  ImportSourceRecord,
  SyncOverviewMetrics,
} from "@/features/data-center/types/data-center.types";

const minutesAgo = (minutes: number): string =>
  new Date(Date.now() - minutes * 60_000).toISOString();

const hoursAgo = (hours: number): string =>
  new Date(Date.now() - hours * 3_600_000).toISOString();

export const INITIAL_IMPORT_SOURCE_RECORDS: ImportSourceRecord[] = [
  {
    id: "google-forms",
    status: "connected",
    lastImportAt: minutesAgo(45),
    importedRecords: 128,
    errors: 0,
  },
  {
    id: "google-sheets",
    status: "connected",
    lastImportAt: minutesAgo(10),
    importedRecords: 342,
    errors: 1,
  },
  {
    id: "csv-import",
    status: "connected",
    lastImportAt: hoursAgo(6),
    importedRecords: 56,
    errors: 2,
  },
  {
    id: "excel-import",
    status: "disconnected",
    lastImportAt: null,
    importedRecords: 0,
    errors: 0,
  },
];

export const INITIAL_EXPORT_DESTINATION_RECORDS: ExportDestinationRecord[] = [
  {
    id: "google-sheets",
    status: "connected",
    lastExportAt: minutesAgo(25),
    exportedRecords: 89,
  },
  {
    id: "csv-export",
    status: "connected",
    lastExportAt: hoursAgo(2),
    exportedRecords: 214,
  },
  {
    id: "excel-export",
    status: "disconnected",
    lastExportAt: null,
    exportedRecords: 0,
  },
];

export const INITIAL_SYNC_OVERVIEW: SyncOverviewMetrics = {
  recentSyncs: 18,
  pendingImports: 4,
  duplicates: 23,
  errors: 3,
  successRate: 94,
};

export const INITIAL_DATA_CENTER_LOGS: DataCenterLogEntry[] = [
  {
    id: "dc-log-1",
    timestamp: minutesAgo(8),
    source: "google-sheets",
    actionKey: "importCompleted",
    status: "success",
  },
  {
    id: "dc-log-2",
    timestamp: minutesAgo(22),
    source: "google-forms",
    actionKey: "newResponsesImported",
    status: "success",
  },
  {
    id: "dc-log-3",
    timestamp: minutesAgo(35),
    source: "synchronization",
    actionKey: "duplicateReview",
    status: "warning",
  },
  {
    id: "dc-log-4",
    timestamp: minutesAgo(50),
    source: "csv-import",
    actionKey: "importFailed",
    status: "failed",
  },
  {
    id: "dc-log-5",
    timestamp: hoursAgo(1),
    source: "csv-export",
    actionKey: "exportCompleted",
    status: "success",
  },
  {
    id: "dc-log-6",
    timestamp: hoursAgo(2),
    source: "google-sheets",
    actionKey: "scheduledSync",
    status: "success",
  },
  {
    id: "dc-log-7",
    timestamp: hoursAgo(3),
    source: "excel-import",
    actionKey: "connectionPending",
    status: "pending",
  },
  {
    id: "dc-log-8",
    timestamp: hoursAgo(5),
    source: "synchronization",
    actionKey: "batchReconciled",
    status: "success",
  },
];
