"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { bridgeApiKeyKeys } from "@/features/bridge/constants/query-keys";
import {
  createBridgeApiKey,
  fetchBridgeApiKeys,
  revokeBridgeApiKey,
} from "@/features/bridge/services/bridge-api-key.service";

export function useBridgeApiKeys() {
  const t = useTranslations("settings.bridgeKeys.toast");
  const queryClient = useQueryClient();

  const listQuery = useQuery({
    queryKey: bridgeApiKeyKeys.list(),
    queryFn: fetchBridgeApiKeys,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: bridgeApiKeyKeys.all });

  const createMutation = useMutation({
    mutationFn: (name?: string) => createBridgeApiKey(name),
    onSuccess: () => {
      void invalidate();
      toast.success(t("created"));
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => revokeBridgeApiKey(id),
    onSuccess: () => {
      void invalidate();
      toast.success(t("revoked"));
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return {
    keys: listQuery.data ?? [],
    isLoading: listQuery.isLoading,
    loadError: listQuery.error,
    createMutation,
    revokeMutation,
  };
}
