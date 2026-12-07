import type { AnalyticsQuery } from "@/features/analytics/types/analytics.types";

export const analyticsQueryKeys = {
  all: ["analytics"] as const,
  report: (query: AnalyticsQuery) =>
    ["analytics", "report", { ...query }] as const,
  options: ["analytics", "options"] as const,
  templates: ["analytics", "templates"] as const,
};
