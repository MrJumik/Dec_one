import { NextResponse } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import {
  appendXRayAnalyticsEvent,
  readXRayAnalyticsSummary,
} from "@/features/xray/services/xray-analytics-db";
import { normalizeXRayAnalyticsEvent } from "@/features/xray/utils/analytics-event";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireApiPermission("use_xray");
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body: unknown = await request.json();
    const event = normalizeXRayAnalyticsEvent(body);
    if (!event) {
      return NextResponse.json(
        { ok: false, error: { code: "INVALID_EVENT", message: "Invalid analytics event." } },
        { status: 400 }
      );
    }

    await appendXRayAnalyticsEvent(auth.principal.userId, event);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "ANALYTICS_ERROR", message: "Failed to store X-Ray event." } },
      { status: 500 }
    );
  }
}

export async function GET(request: Request): Promise<NextResponse> {
  const auth = await requireApiPermission("use_xray");
  if (!auth.ok) {
    return auth.response;
  }

  const params = new URL(request.url).searchParams;
  const fromParam = params.get("from");
  const toParam = params.get("to");
  const from = fromParam ? new Date(fromParam) : null;
  const to = toParam ? new Date(toParam) : null;
  const isInvalid =
    (fromParam && (!from || Number.isNaN(from.getTime()))) ||
    (toParam && (!to || Number.isNaN(to.getTime()))) ||
    (from && to && from > to);

  if (isInvalid) {
    return NextResponse.json(
      { ok: false, error: { code: "INVALID_RANGE", message: "Invalid date range." } },
      { status: 400 }
    );
  }

  try {
    const summary = await readXRayAnalyticsSummary(auth.principal.userId, {
      from: from?.toISOString(),
      to: to?.toISOString(),
    });
    return NextResponse.json({ ok: true, summary });
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "ANALYTICS_ERROR", message: "Failed to read X-Ray events." } },
      { status: 500 }
    );
  }
}
