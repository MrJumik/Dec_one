import { NextResponse, type NextRequest } from "next/server";

import {
  GoogleConnectionError,
  startGoogleCalendarConnection,
} from "@/features/calendar/services/google-connection.service";
import { googleConnectionErrorResponse } from "@/features/calendar/utils/google-connection-error-response";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { apiError } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission("view_calendar");
  if (!auth.ok) return auth.response;

  const ownerKind = request.nextUrl.searchParams.get("ownerKind") ?? "internal";
  const externalPersonId = request.nextUrl.searchParams.get("externalPersonId") ?? undefined;
  if (ownerKind !== "internal" && ownerKind !== "external") {
    return apiError("invalid_request", "Unsupported calendar owner.", 400);
  }

  const canManageAll = auth.principal.permissionSet.has("manage_calendar_connections");
  if (
    ownerKind === "internal" &&
    !canManageAll &&
    !auth.principal.permissionSet.has("create_meetings")
  ) {
    return apiError("forbidden", "You cannot connect a scheduling calendar.", 403);
  }
  if (ownerKind === "external" && !canManageAll) {
    return apiError("forbidden", "You cannot connect an external calendar.", 403);
  }

  try {
    const data = await startGoogleCalendarConnection(auth.principal, {
      ownerKind,
      externalPersonId,
    });
    return NextResponse.json({ data });
  } catch (error) {
    if (error instanceof GoogleConnectionError && error.code === "impersonation_not_allowed") {
      return apiError(error.code, error.message, error.status);
    }
    return googleConnectionErrorResponse(error);
  }
}
