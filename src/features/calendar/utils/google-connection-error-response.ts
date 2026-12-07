import { NextResponse } from "next/server";

import { GoogleConnectionError } from "@/features/calendar/services/google-connection.service";
import { GoogleCalendarConfigError } from "@/lib/integrations/google-calendar/config";

export function googleConnectionErrorResponse(error: unknown): NextResponse {
  if (error instanceof GoogleCalendarConfigError) {
    return NextResponse.json(
      { code: "calendar_integration_not_configured", message: error.message },
      { status: 503 }
    );
  }
  if (error instanceof GoogleConnectionError) {
    return NextResponse.json(
      { code: error.code, message: error.message },
      { status: error.status }
    );
  }

  console.error("[Calendar] Google connection error:", error);
  return NextResponse.json(
    { code: "calendar_connection_failed", message: "Google Calendar operation failed." },
    { status: 500 }
  );
}
