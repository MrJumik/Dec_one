import { NextResponse } from "next/server";
import { z } from "zod";

import {
  runGoogleSheetsImport,
  type GoogleSheetsImportMode,
} from "@/features/integrations/services/google-sheets-import.service";
import type { GoogleSheetsImportResponse } from "@/features/candidates/types/candidate-import.types";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { isPresentationMode } from "@/lib/demo/config";

const importRequestSchema = z.object({
  mode: z.enum(["selected", "all_new"]),
  rowIds: z.array(z.string()).optional(),
});

function logImportRouteResponse(result: GoogleSheetsImportResponse): void {
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  console.info("[GoogleSheetsImportRoute] response debug attached", {
    hasDebug: Boolean(result.debug),
    summary: result.summary,
    error: result.error,
  });
}

export async function POST(request: Request) {
  const auth = await requireApiPermission("manage_integrations");
  if (!auth.ok) {
    return auth.response;
  }

  if (isPresentationMode()) {
    return NextResponse.json({
      success: true,
      summary: { imported: 0, duplicates: 0, failed: 0, skipped: 0 },
      results: [],
    } satisfies GoogleSheetsImportResponse);
  }

  try {
    const body = importRequestSchema.parse(await request.json());

    console.info("[GoogleSheetsImportRoute] POST /api/google/import", {
      mode: body.mode,
      rowIdCount: body.rowIds?.length ?? 0,
      nodeEnv: process.env.NODE_ENV,
    });

    const result = await runGoogleSheetsImport({
      mode: body.mode as GoogleSheetsImportMode,
      rowIds: body.rowIds,
    });

    if (!result.success) {
      logImportRouteResponse(result);
      return NextResponse.json(result, { status: result.error ? 502 : 500 });
    }

    logImportRouteResponse(result);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[GoogleSheetsImportRoute] unhandled exception:", error);
    if (error instanceof Error && error.stack) {
      console.error("[GoogleSheetsImportRoute] stack trace:\n", error.stack);
    }

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          summary: { imported: 0, duplicates: 0, failed: 0, skipped: 0 },
          results: [],
          error: "Invalid import request",
          debug:
            process.env.NODE_ENV === "development"
              ? { validationIssues: error.issues }
              : undefined,
        } satisfies GoogleSheetsImportResponse,
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        summary: { imported: 0, duplicates: 0, failed: 0, skipped: 0 },
        results: [],
        error: error instanceof Error ? error.message : "Import failed",
        debug:
          process.env.NODE_ENV === "development" && error instanceof Error
            ? { name: error.name, message: error.message, stack: error.stack }
            : undefined,
      } satisfies GoogleSheetsImportResponse,
      { status: 500 },
    );
  }
}
