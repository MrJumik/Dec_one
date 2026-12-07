"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { xrayQueryKeys } from "@/features/xray/constants/query-keys";
import {
  createXRayHistoryApi,
  deleteXRayHistoryApi,
  fetchXRayHistory,
} from "@/features/xray/services/xray-api.service";
import { XRAY_HISTORY_LIMIT } from "@/features/xray/utils/history-schema";
import type { XRayHistoryItem } from "@/features/xray/types/xray.types";

export function useXRayHistory() {
  const queryClient = useQueryClient();
  const queryKey = xrayQueryKeys.history();

  const listQuery = useQuery({
    queryKey,
    queryFn: fetchXRayHistory,
    staleTime: 60_000,
  });

  const saveMutation = useMutation({
    mutationFn: createXRayHistoryApi,
    onSuccess: (saved) => {
      queryClient.setQueryData<XRayHistoryItem[]>(queryKey, (current) =>
        [saved, ...(current ?? [])].slice(0, XRAY_HISTORY_LIMIT)
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteXRayHistoryApi,
    onSuccess: (_result, id) => {
      queryClient.setQueryData<XRayHistoryItem[]>(queryKey, (current) =>
        (current ?? []).filter((item) => item.id !== id)
      );
    },
  });

  return {
    items: listQuery.data ?? [],
    isLoading: listQuery.isLoading,
    error: listQuery.error,
    saveMutation,
    deleteMutation,
  };
}
