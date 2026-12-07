import { invalidateApplicationQueries } from "@/features/applications/services/application.service";
import type { GoogleSheetsImportResponse } from "@/features/candidates/types/candidate-import.types";
import {
  updateIntegrationSettings,
  updateIntegrationSyncType,
} from "@/features/integrations/services/integration.service";
import { useIntegrationsStore } from "@/features/integrations/stores/integrations.store";
import type {
  GoogleSheetsConnectionSnapshot,
  GoogleSheetsImportResult,
  GoogleSheetsPreviewResult,
  GoogleSheetsSettingsForm,
  GoogleSheetsTestConnectionResult,
} from "@/features/integrations/types/google-sheets.types";
import type {
  GoogleSheetsPreviewResponse,
  GoogleSheetsTestResponse,
} from "@/lib/google/google-sheets.types";
import type { GoogleSheetsImportMode } from "@/features/integrations/services/google-sheets-import.service";

function buildSnapshot(
  response: Pick<GoogleSheetsTestResponse, "spreadsheetTitle" | "sheetName" | "totalRows">,
): GoogleSheetsConnectionSnapshot {
  return {
    spreadsheetTitle: response.spreadsheetTitle ?? "Untitled spreadsheet",
    sheetName: response.sheetName ?? "Sheet1",
    totalRows: response.totalRows ?? 0,
    checkedAt: new Date().toISOString(),
  };
}

async function fetchGoogleSheetsTest(): Promise<GoogleSheetsTestResponse> {
  const response = await fetch("/api/google/test", {
    method: "GET",
    cache: "no-store",
  });

  return (await response.json()) as GoogleSheetsTestResponse;
}

async function fetchGoogleSheetsPreview(): Promise<GoogleSheetsPreviewResponse> {
  const response = await fetch("/api/google/preview", {
    method: "GET",
    cache: "no-store",
  });

  return (await response.json()) as GoogleSheetsPreviewResponse;
}

function persistConnectionSnapshot(snapshot: GoogleSheetsConnectionSnapshot): void {
  useIntegrationsStore.getState().updateSettings("google-sheets", {
    spreadsheetTitle: snapshot.spreadsheetTitle,
    connectedSheetName: snapshot.sheetName,
    sheetRowCount: snapshot.totalRows,
  });
  useIntegrationsStore.getState().markSynced(
    "google-sheets",
    `Connection verified — ${snapshot.totalRows} rows in "${snapshot.sheetName}".`,
  );
  useIntegrationsStore.getState().connect("google-sheets");
}

export async function testGoogleSheetsConnection(): Promise<GoogleSheetsTestConnectionResult> {
  try {
    const result = await fetchGoogleSheetsTest();

    if (!result.success) {
      return {
        ok: false,
        message: result.error ?? "Connection failed",
      };
    }

    const snapshot = buildSnapshot(result);
    persistConnectionSnapshot(snapshot);

    return {
      ok: true,
      message: "Connected",
      snapshot,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

export async function previewGoogleSheetsCandidates(): Promise<GoogleSheetsPreviewResult> {
  try {
    const result = await fetchGoogleSheetsPreview();

    if (!result.success) {
      return {
        ok: false,
        message: result.error ?? "Failed to load preview",
        candidates: [],
      };
    }

    const snapshot = buildSnapshot(result);
    persistConnectionSnapshot(snapshot);

    return {
      ok: true,
      message: `Loaded ${result.candidates?.length ?? 0} candidate rows for preview.`,
      snapshot,
      candidates: result.candidates ?? [],
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Failed to load preview",
      candidates: [],
    };
  }
}

export async function importGoogleSheetsCandidates(options: {
  mode: GoogleSheetsImportMode;
  rowIds?: string[];
}): Promise<GoogleSheetsImportResult> {
  try {
    const response = await fetch("/api/google/import", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(options),
    });

    const result = (await response.json()) as GoogleSheetsImportResponse;

    if (result.success) {
      invalidateApplicationQueries();
      useIntegrationsStore.getState().markSynced(
        "google-sheets",
        `Imported ${result.summary.imported} new, ${result.summary.duplicates} duplicates, ${result.summary.failed} failed.`,
        result.summary.failed > 0 && result.summary.imported === 0,
        {
          imported: result.summary.imported,
          duplicates: result.summary.duplicates,
          errors: result.summary.failed,
        },
      );
    }

    return {
      ok: result.success,
      message: result.error ?? "Import completed",
      summary: result.summary,
      results: result.results,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Import failed",
      summary: { imported: 0, duplicates: 0, failed: 0, skipped: 0 },
      results: [],
    };
  }
}

export function saveGoogleSheetsSettings(settings: GoogleSheetsSettingsForm): void {
  updateIntegrationSettings("google-sheets", {
    spreadsheetId: settings.spreadsheetId.trim(),
    worksheetName: settings.worksheetName.trim(),
    headerRow: settings.headerRow,
    autoSync: settings.autoSync,
    syncIntervalMinutes: settings.syncIntervalMinutes,
    syncEnabled: settings.autoSync,
  });
  updateIntegrationSyncType("google-sheets", settings.autoSync ? "automatic" : "manual");
}
