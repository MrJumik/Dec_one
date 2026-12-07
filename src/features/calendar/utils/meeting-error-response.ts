import { NextResponse } from "next/server";

import {
  meetingCommandErrorCode,
  meetingCommandErrorStatus,
} from "@/features/calendar/services/meeting-command.service";

export function meetingErrorResponse(error: unknown): NextResponse {
  const status = meetingCommandErrorStatus(error);
  if (status === 500) {
    console.error("[Calendar] Meeting operation failed:", error);
  }

  return NextResponse.json(
    {
      code: meetingCommandErrorCode(error),
      message:
        error instanceof Error && status < 500
          ? error.message
          : "Calendar operation failed. Please try again.",
    },
    { status }
  );
}
