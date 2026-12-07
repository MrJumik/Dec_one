import { NextResponse } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { isPresentationMode } from "@/lib/demo/config";
import { getDemoApplications } from "@/lib/demo/demo-applications.store";
import { applicationRepository } from "@/lib/repositories";
import {
  getRows,
  getSheetNames,
  getSpreadsheet,
} from "@/lib/google/google-sheets.service";
import { mapRowsToImportRows } from "@/lib/google/google-sheets.mapper";
import type { GoogleSheetsPreviewCandidate } from "@/lib/google/google-sheets.types";

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Failed to load Google Sheets preview";
}

function getErrorStatus(error: unknown): number {
  if (!(error instanceof Error)) {
    return 500;
  }

  if (error.message.includes("GOOGLE_SPREADSHEET_ID")) {
    return 500;
  }

  if ("code" in error && typeof error.code === "number") {
    return error.code >= 400 && error.code < 600 ? error.code : 502;
  }

  return 502;
}

export async function GET() {
  const auth = await requireApiPermission("manage_integrations");
  if (!auth.ok) {
    return auth.response;
  }

  if (isPresentationMode()) {
    const applications = getDemoApplications();
    return NextResponse.json({
      success: true,
      spreadsheetTitle: "Presentation Mode — Demo Data",
      sheetName: "Applications",
      totalRows: applications.length,
      candidates: applications.map((app) => ({
        id: app.id,
        fullName: app.candidateName,
        phone: app.candidatePhone,
        email: app.candidateEmail,
        appliedPosition: app.positionTitle,
        submissionDate: app.submittedAt,
        resumeUrl: app.questionnaireAnswers.find((q) => q.questionKey === "resumeUrl")?.answer,
        questionnaire: Object.fromEntries(
          app.questionnaireAnswers.map((q) => [q.questionKey, q.answer])
        ),
        isNew: app.isNew,
        importStatus: app.status === "duplicate" ? "duplicate" : app.isNew ? "new" : "imported",
      })),
      presentationMode: true,
    });
  }

  try {
    const spreadsheet = await getSpreadsheet();
    const sheetNames = await getSheetNames();
    const firstSheetName = sheetNames[0];

    if (!firstSheetName) {
      return NextResponse.json(
        {
          success: false,
          error: "Spreadsheet has no worksheets",
        },
        { status: 404 },
      );
    }

    const rows = await getRows(firstSheetName);
    const importRows = mapRowsToImportRows(rows);
    const duplicateMatches = await applicationRepository.findDuplicatesForRows(
      importRows.map((row) => ({
        phone: row.phone,
        email: row.email,
      })),
    );

    const candidates: GoogleSheetsPreviewCandidate[] = importRows.map((row, index) => {
      const duplicate = duplicateMatches[index];

      return {
        id: row.id,
        fullName: row.fullName,
        phone: row.phone,
        email: row.email,
        appliedPosition: row.appliedPosition,
        submissionDate: row.submissionDate,
        birthDate: row.birthDate,
        resumeUrl: row.resumeUrl,
        questionnaire: row.questionnaire,
        isNew: !duplicate,
        importStatus: duplicate ? "duplicate" : "new",
        duplicateApplicationId: duplicate?.applicationId,
        duplicateMatchedBy: duplicate?.matchedBy,
      };
    });

    return NextResponse.json({
      success: true,
      spreadsheetTitle: spreadsheet.properties?.title ?? "Untitled spreadsheet",
      sheetName: firstSheetName,
      totalRows: rows.length,
      candidates,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: getErrorMessage(error),
      },
      { status: getErrorStatus(error),
      },
    );
  }
}
