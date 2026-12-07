"use client";

import { useQuery } from "@tanstack/react-query";

import { analyticsQueryKeys } from "@/features/analytics/constants/analytics-query-keys";
import { fetchAnalyticsReport } from "@/features/analytics/services/analytics-api.service";
import type { AnalyticsQuery } from "@/features/analytics/types/analytics.types";

export function useAnalyticsReport(query: AnalyticsQuery) {
  const queryKey = analyticsQueryKeys.report(query);

  const result = useQuery({
    queryKey,
    queryFn: () => fetchAnalyticsReport(query),
    staleTime: 60_000,
  });

  return {
    report: result.data ?? null,
    isLoading: result.isLoading,
    isFetching: result.isFetching,
    error: result.error,
    refetch: result.refetch,
  };
}
