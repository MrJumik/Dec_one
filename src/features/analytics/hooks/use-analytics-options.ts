"use client";

import { useQuery } from "@tanstack/react-query";

import { analyticsQueryKeys } from "@/features/analytics/constants/analytics-query-keys";
import { fetchAnalyticsOptions } from "@/features/analytics/services/analytics-api.service";

export function useAnalyticsOptions() {
  const result = useQuery({
    queryKey: analyticsQueryKeys.options,
    queryFn: fetchAnalyticsOptions,
    staleTime: 5 * 60_000,
  });

  return {
    options: result.data ?? {
      recruiters: [],
      departments: [],
      vacancies: [],
      sources: [],
      seniorities: [],
    },
    isLoading: result.isLoading,
    error: result.error,
  };
}
