import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";
import type { AnalyticsReadScope } from "@/features/analytics/types/analytics.types";
import { loadAnalyticsIdentityCatalog } from "@/features/analytics/services/analytics-identity.service";
import { resolveCanonicalUserId } from "@/features/analytics/utils/analytics-identity";
import { resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";

/** Builds the server-side read scope used by every analytics report and option query. */
export async function buildAnalyticsReadScope(
  principal: ServerPrincipal
): Promise<AnalyticsReadScope> {
  const [accessibleBaseIds, identity] = await Promise.all([
    resolveAccessibleBaseIds(principal),
    loadAnalyticsIdentityCatalog(),
  ]);

  return {
    accessibleBaseIds,
    canViewRecruiterAnalytics: principal.permissionSet.has("view_recruiter_analytics"),
    canViewDepartmentAnalytics: principal.permissionSet.has("view_department_analytics"),
    principalUserId:
      resolveCanonicalUserId(principal.userId, identity.aliases) ?? principal.userId,
    aliases: identity.aliases,
    userLabels: identity.labels,
  };
}
