import type {
  GoogleSheetsImportResponse,
  GoogleSheetsImportRowResult,
  GoogleSheetsImportSummary,
} from "@/features/candidates/types/candidate-import.types";
import { mapSheetRowToApplicationInput } from "@/features/integrations/services/google-sheets-application.mapper";
import {
  finishGoogleSheetsImportDebug,
  isGoogleSheetsImportDebugEnabled,
  startGoogleSheetsImportDebug,
} from "@/features/integrations/services/google-sheets-import.diagnostics";
import { getRows, getSheetNames } from "@/lib/google/google-sheets.service";
import { mapRowsToImportRows } from "@/lib/google/google-sheets.mapper";
import type { GoogleSheetsImportRow } from "@/lib/google/google-sheets.types";
import { applicationRepository, RepositoryError } from "@/lib/repositories";

export type GoogleSheetsImportMode = "selected" | "all_new";

export interface RunGoogleSheetsImportOptions {
  mode: GoogleSheetsImportMode;
  rowIds?: string[];
}

function createEmptySummary(): GoogleSheetsImportSummary {
  return {
    imported: 0,
    duplicates: 0,
    failed: 0,
    skipped: 0,
  };
}

function incrementSummary(
  summary: GoogleSheetsImportSummary,
  result: GoogleSheetsImportRowResult,
): void {
  if (result.status === "imported") {
    summary.imported += 1;
    return;
  }

  if (result.status === "duplicate") {
    summary.duplicates += 1;
    return;
  }

  if (result.status === "failed") {
    summary.failed += 1;
    return;
  }

  summary.skipped += 1;
}

async function filterRowsForImport(
  rows: GoogleSheetsImportRow[],
  mode: GoogleSheetsImportMode,
  rowIds: string[] | undefined,
): Promise<GoogleSheetsImportRow[]> {
  if (mode === "selected") {
    const selected = new Set(rowIds ?? []);
    return rows.filter((row) => selected.has(row.id));
  }

  const duplicateMatches = await applicationRepository.findDuplicatesForRows(
    rows.map((row) => ({ phone: row.phone, email: row.email })),
  );

  return rows.filter((_row, index) => duplicateMatches[index] === null);
}

export async function runGoogleSheetsImport(
  options: RunGoogleSheetsImportOptions,
): Promise<GoogleSheetsImportResponse> {
  const summary = createEmptySummary();
  const results: GoogleSheetsImportRowResult[] = [];
  const debugEnabled = isGoogleSheetsImportDebugEnabled();
  const debugCollector = debugEnabled
    ? startGoogleSheetsImportDebug(options.mode, options.rowIds)
    : null;

  const buildResponse = (
    response: Omit<GoogleSheetsImportResponse, "debug">,
  ): GoogleSheetsImportResponse => {
    if (!debugEnabled) {
      return response;
    }

    return {
      ...response,
      debug: finishGoogleSheetsImportDebug(),
    };
  };

  try {
    debugCollector?.logSpreadsheetId(process.env.GOOGLE_SPREADSHEET_ID);

    const sheetNames = await getSheetNames();
    debugCollector?.logSheetNames(sheetNames);
    const firstSheetName = sheetNames[0];

    if (!firstSheetName) {
      return buildResponse({
        success: false,
        summary,
        results,
        error: "Spreadsheet has no worksheets",
      });
    }

    const rawRows = await getRows(firstSheetName);
    debugCollector?.logRawRows(firstSheetName, rawRows);
    const allRows = mapRowsToImportRows(rawRows);
    debugCollector?.logMappedRows(allRows);
    const importRows = await filterRowsForImport(
      allRows,
      options.mode,
      options.rowIds,
    );
    debugCollector?.logFilteredImportRows(importRows);

    if (importRows.length === 0) {
      return buildResponse({
        success: true,
        summary,
        results,
        error:
          options.mode === "selected"
            ? "No rows selected for import"
            : "No new rows to import",
      });
    }

    for (const row of importRows) {
      if (!row.fullName.trim() && !row.phone.trim() && !row.email.trim()) {
        const failedResult: GoogleSheetsImportRowResult = {
          rowId: row.id,
          status: "failed",
          error: "Row is missing name, phone, and email",
        };
        results.push(failedResult);
        incrementSummary(summary, failedResult);
        continue;
      }

      const duplicate = await applicationRepository.findDuplicate(
        { phone: row.phone, email: row.email },
      );

      if (duplicate) {
        const duplicateResult: GoogleSheetsImportRowResult = {
          rowId: row.id,
          status: "duplicate",
          duplicateApplicationId: duplicate.applicationId,
          matchedBy: duplicate.matchedBy,
        };
        results.push(duplicateResult);
        incrementSummary(summary, duplicateResult);
        continue;
      }

      try {
        const input = mapSheetRowToApplicationInput(row);
        const created = await applicationRepository.create(input);
        const importedResult: GoogleSheetsImportRowResult = {
          rowId: row.id,
          status: "imported",
          applicationId: created.id,
        };
        results.push(importedResult);
        incrementSummary(summary, importedResult);
      } catch (error) {
        debugCollector?.logException(`import row ${row.id}`, error);

        if (error instanceof RepositoryError && error.code === "APPLICATION_DUPLICATE") {
          const duplicateResult: GoogleSheetsImportRowResult = {
            rowId: row.id,
            status: "duplicate",
            duplicateApplicationId:
              typeof error.cause === "object" &&
              error.cause !== null &&
              "applicationId" in error.cause
                ? String((error.cause as { applicationId: string }).applicationId)
                : undefined,
            matchedBy:
              typeof error.cause === "object" &&
              error.cause !== null &&
              "matchedBy" in error.cause
                ? (error.cause as { matchedBy: "phone" | "email" }).matchedBy
                : undefined,
          };
          results.push(duplicateResult);
          incrementSummary(summary, duplicateResult);
          continue;
        }

        const failedResult: GoogleSheetsImportRowResult = {
          rowId: row.id,
          status: "failed",
          error: error instanceof Error ? error.message : "Import failed",
        };
        results.push(failedResult);
        incrementSummary(summary, failedResult);
      }
    }

    return buildResponse({
      success: true,
      summary,
      results,
    });
  } catch (error) {
    debugCollector?.logException("runGoogleSheetsImport", error);

    return buildResponse({
      success: false,
      summary,
      results,
      error: error instanceof Error ? error.message : "Import failed",
    });
  }
}
