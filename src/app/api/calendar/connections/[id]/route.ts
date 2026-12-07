import { NextResponse } from "next/server";

import {
  disconnectGoogleConnectionForPrincipal,
  GoogleConnectionError,
} from "@/features/calendar/services/google-connection.service";
import { googleConnectionErrorResponse } from "@/features/calendar/utils/google-connection-error-response";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("view_calendar");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    await disconnectGoogleConnectionForPrincipal(id, auth.principal);
    return NextResponse.json({ data: { id, status: "disconnected" } });
  } catch (error) {
    if (error instanceof GoogleConnectionError && error.code === "not_found") {
      return NextResponse.json(
        { code: error.code, message: error.message },
        { status: 404 }
      );
    }
    return googleConnectionErrorResponse(error);
  }
}
