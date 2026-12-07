import { DEFAULT_ANALYTICS_PROCESS_RULES } from "@/features/analytics/constants/analytics-catalogs";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { listLocalEntities } from "@/lib/local-db/app-state-db";

export interface AnalyticsProcessRules {
  requireRejectionReason: boolean;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/**
 * Process rules live in persisted settings so an admin UI can later toggle
 * them without code changes. Missing configuration keeps the permissive default.
 */
export async function getAnalyticsProcessRules(): Promise<AnalyticsProcessRules> {
  const settings = await listLocalEntities<Record<string, unknown>>("settings");
  const analytics = settings
    .map((item) => asRecord(item.analytics))
    .find((item): item is Record<string, unknown> => item !== null);

  return {
    requireRejectionReason:
      typeof analytics?.requireRejectionReason === "boolean"
        ? analytics.requireRejectionReason
        : DEFAULT_ANALYTICS_PROCESS_RULES.requireRejectionReason,
  };
}

export function validateRejectionReason(
  candidate: Pick<Candidate, "stage" | "rejectionReasonId">,
  rules: AnalyticsProcessRules
): string | null {
  if (candidate.stage !== "rejected" || !rules.requireRejectionReason) return null;
  if (typeof candidate.rejectionReasonId === "string" && candidate.rejectionReasonId.trim()) {
    return null;
  }

  return "A rejection reason is required by the current process rules.";
}
