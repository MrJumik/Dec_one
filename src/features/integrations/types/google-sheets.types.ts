import type { GoogleSheetsPreviewCandidate } from "@/lib/google/google-sheets.types";
import type {
  GoogleSheetsImportRowResult,
  GoogleSheetsImportSummary,
} from "@/features/candidates/types/candidate-import.types";

export const GOOGLE_SHEETS_SYNC_INTERVALS = [
  { value: 15, labelKey: "intervals.15m" },
  { value: 30, labelKey: "intervals.30m" },
  { value: 60, labelKey: "intervals.1h" },
  { value: 360, labelKey: "intervals.6h" },
  { value: 1440, labelKey: "intervals.24h" },
] as const;

export interface GoogleSheetsSettingsForm {
  spreadsheetId: string;
  worksheetName: string;
  headerRow: number;
  autoSync: boolean;
  syncIntervalMinutes: number;
}

export interface GoogleSheetsConnectionSnapshot {
  spreadsheetTitle: string;
  sheetName: string;
  totalRows: number;
  checkedAt: string;
}

export interface GoogleSheetsSyncMetrics {
  imported: number;
  duplicates: number;
  errors: number;
}

export interface GoogleSheetsTestConnectionResult {
  ok: boolean;
  message: string;
  snapshot?: GoogleSheetsConnectionSnapshot;
}

export interface GoogleSheetsPreviewResult {
  ok: boolean;
  message: string;
  snapshot?: GoogleSheetsConnectionSnapshot;
  candidates: GoogleSheetsPreviewCandidate[];
}

export interface GoogleSheetsImportResult {
  ok: boolean;
  message: string;
  summary: GoogleSheetsImportSummary;
  results: GoogleSheetsImportRowResult[];
}
