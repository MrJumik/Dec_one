import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";
import type { AnalyticsActor } from "@/features/analytics/types/analytics.types";

/**
 * Keeps the real operator separate from the effective user so historical
 * reports can attribute actions correctly under impersonation.
 */
export function analyticsActorFromPrincipal(principal: ServerPrincipal): AnalyticsActor {
  return {
    userId: principal.userId,
    userName: principal.actorName,
    actorId: principal.actorId,
    actorName: principal.actorName,
    impersonationSessionId: principal.impersonationSessionId,
  };
}
