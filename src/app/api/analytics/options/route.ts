import { NextResponse } from "next/server";

import { buildAnalyticsReadScope } from "@/features/analytics/services/analytics-access.service";
import { listAnalyticsOptions } from "@/features/analytics/services/analytics-report.service";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { apiError } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const auth = await requireApiPermission("view_analytics");
  if (!auth.ok) return auth.response;

  try {
    const scope = await buildAnalyticsReadScope(auth.principal);
    const data = await listAnalyticsOptions(scope);
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    console.error("[Analytics] Failed to load filter options:", error);
    return apiError("analytics_options_failed", "Failed to load analytics options.", 500);
  }
}
