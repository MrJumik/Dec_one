import { NextResponse, type NextRequest } from "next/server";

import { buildAnalyticsReadScope } from "@/features/analytics/services/analytics-access.service";
import { getAnalyticsReport, normalizeAnalyticsQuery } from "@/features/analytics/services/analytics-report.service";
import { forbidden, requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { resolveCanonicalUserId } from "@/features/analytics/utils/analytics-identity";
import { apiError, assertBaseAccess } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireApiPermission("view_analytics");
  if (!auth.ok) return auth.response;

  const query = normalizeAnalyticsQuery(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );
  if (!query) {
    return apiError("invalid_request", "Invalid analytics query parameters.", 400);
  }

  const scope = await buildAnalyticsReadScope(auth.principal);
  const baseError = assertBaseAccess(query.base, scope.accessibleBaseIds ?? null);
  if (baseError) return baseError;

  if (
    query.recruiterId &&
    scope.canViewRecruiterAnalytics === false &&
    resolveCanonicalUserId(query.recruiterId, scope.aliases) !== scope.principalUserId
  ) {
    return forbidden("You can only view your own recruiter analytics.");
  }

  if (query.departmentId && scope.canViewDepartmentAnalytics === false) {
    return forbidden("You do not have permission to view department analytics.");
  }

  try {
    const data = await getAnalyticsReport(query, undefined, scope);
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    console.error("[Analytics] Failed to build report:", error);
    return apiError("analytics_report_failed", "Failed to build analytics report.", 500);
  }
}
