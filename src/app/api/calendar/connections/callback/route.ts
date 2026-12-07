import { NextResponse, type NextRequest } from "next/server";

import { completeGoogleCalendarConnection } from "@/features/calendar/services/google-connection.service";
import { ROUTES } from "@/lib/constants/routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectWithStatus(request: NextRequest, status: string): NextResponse {
  const url = new URL(ROUTES.SETTINGS_CALENDAR, request.url);
  url.searchParams.set("google", status);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (request.nextUrl.searchParams.get("error") || !code) {
    return redirectWithStatus(request, "denied");
  }

  const state = request.nextUrl.searchParams.get("state");
  if (!state) return redirectWithStatus(request, "error");

  try {
    await completeGoogleCalendarConnection(code, state);
    return redirectWithStatus(request, "connected");
  } catch (error) {
    console.error("[Calendar] Google OAuth callback failed:", error);
    return redirectWithStatus(request, "error");
  }
}
