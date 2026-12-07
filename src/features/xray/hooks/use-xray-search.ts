"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { xrayQueryKeys } from "@/features/xray/constants/query-keys";
import {
  checkXRayUrlsApi,
  fetchXRayAnalyticsSummary,
  runXRaySearchApi,
} from "@/features/xray/services/xray-api.service";
import type { XRayAnalyticsRange } from "@/features/xray/types/xray.types";

export function useXRaySearchMutation() {
  return useMutation({ mutationFn: runXRaySearchApi });
}

export function useXRayUrlStatusMutation() {
  return useMutation({ mutationFn: checkXRayUrlsApi });
}

export function useXRayAnalyticsSummary(
  range?: XRayAnalyticsRange,
  enabled = true
) {
  return useQuery({
    queryKey: [
      ...xrayQueryKeys.analytics(),
      range?.from ?? null,
      range?.to ?? null,
    ],
    queryFn: () => fetchXRayAnalyticsSummary(range),
    staleTime: 60_000,
    enabled,
  });
}
