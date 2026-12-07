import { NextResponse } from "next/server";

import {
  getRows,
  getSheetNames,
  getSpreadsheet,
} from "@/lib/google/google-sheets.service";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { isPresentationMode } from "@/lib/demo/config";
import { getDemoApplications } from "@/lib/demo/demo-applications.store";

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Failed to connect to Google Sheets";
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
      presentationMode: true,
      spreadsheetTitle: "Presentation Mode — Demo Data",
      sheetName: "Applications",
      totalRows: applications.length,
      firstFiveRows: applications.slice(0, 5).map((app) => ({
        name: app.candidateName,
        position: app.positionTitle,
        phone: app.candidatePhone,
      })),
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

    return NextResponse.json({
      success: true,
      spreadsheetTitle: spreadsheet.properties?.title ?? "Untitled spreadsheet",
      sheetName: firstSheetName,
      totalRows: rows.length,
      firstFiveRows: rows.slice(0, 5),
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: getErrorMessage(error),
      },
      { status: getErrorStatus(error) },
    );
  }
}
