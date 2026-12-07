import { NextResponse, type NextRequest } from "next/server";

import { apiError } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Readiness endpoint for Google Calendar push notifications. It acknowledges
 * notifications only; it does not import event details into the ATS and does
 * not claim two-way synchronization. A future two-way adapter can subscribe
 * here without exposing private Google event data to the browser.
 */
export async function POST(request: NextRequest) {
  const expected = process.env.GOOGLE_CALENDAR_WEBHOOK_TOKEN?.trim();
  if (!expected) {
    return apiError("webhook_not_configured", "Google Calendar webhook is disabled.", 503);
  }

  const token = request.headers.get("x-goog-channel-token");
  if (!token || token !== expected) {
    return apiError("invalid_webhook_token", "Invalid webhook channel token.", 401);
  }

  return NextResponse.json({ data: { received: true, twoWaySync: false } });
}
