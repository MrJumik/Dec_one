"use client";

import { useMemo } from "react";

import { useIntegration } from "@/features/integrations/hooks/use-integrations";
import {
  importGoogleSheetsCandidates,
  previewGoogleSheetsCandidates,
  saveGoogleSheetsSettings,
  testGoogleSheetsConnection,
} from "@/features/integrations/services/google-sheets.service";
import type {
  GoogleSheetsConnectionSnapshot,
  GoogleSheetsSettingsForm,
} from "@/features/integrations/types/google-sheets.types";
import { useIntegrationsStore } from "@/features/integrations/stores/integrations.store";

function useGoogleSheetsIntegration() {
  const syncLog = useIntegrationsStore((state) => state.syncLog);
  const {
    integration,
    connect,
    disconnect,
  } = useIntegration("google-sheets");

  const activity = useMemo(
    () => syncLog.filter((entry) => entry.integrationId === "google-sheets"),
    [syncLog],
  );

  const settingsForm: GoogleSheetsSettingsForm | null = integration
    ? {
        spreadsheetId: integration.settings.spreadsheetId,
        worksheetName: integration.settings.worksheetName,
        headerRow: integration.settings.headerRow,
        autoSync: integration.settings.autoSync,
        syncIntervalMinutes: integration.settings.syncIntervalMinutes,
      }
    : null;

  const connectionSnapshot: GoogleSheetsConnectionSnapshot | null = integration
    ?.settings.spreadsheetTitle &&
    integration.settings.connectedSheetName
    ? {
        spreadsheetTitle: integration.settings.spreadsheetTitle,
        sheetName: integration.settings.connectedSheetName,
        totalRows: integration.settings.sheetRowCount,
        checkedAt: integration.lastSyncAt ?? new Date().toISOString(),
      }
    : null;

  return {
    integration,
    settingsForm,
    connectionSnapshot,
    activity,
    connect,
    disconnect,
    testConnection: testGoogleSheetsConnection,
    previewCandidates: previewGoogleSheetsCandidates,
    importCandidates: importGoogleSheetsCandidates,
    saveSettings: saveGoogleSheetsSettings,
  };
}

export { useGoogleSheetsIntegration };
