"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { analyticsQueryKeys } from "@/features/analytics/constants/analytics-query-keys";
import {
  createAnalyticsTemplate,
  deleteAnalyticsTemplate,
  fetchAnalyticsTemplates,
  updateAnalyticsTemplate,
  type SaveAnalyticsTemplateInput,
} from "@/features/analytics/services/analytics-api.service";

export function useAnalyticsTemplates() {
  const queryClient = useQueryClient();
  const t = useTranslations("analyticsPage.report");
  const queryKey = analyticsQueryKeys.templates;

  const listQuery = useQuery({
    queryKey,
    queryFn: fetchAnalyticsTemplates,
    staleTime: 60_000,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey });

  const createMutation = useMutation({
    mutationFn: (input: SaveAnalyticsTemplateInput) => createAnalyticsTemplate(input),
    onSuccess: () => {
      toast.success(t("saved"));
      void invalidate();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: SaveAnalyticsTemplateInput }) =>
      updateAnalyticsTemplate(id, input),
    onSuccess: () => {
      toast.success(t("updated"));
      void invalidate();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAnalyticsTemplate(id),
    onSuccess: () => {
      toast.success(t("deleted"));
      void invalidate();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return {
    templates: listQuery.data ?? [],
    isLoading: listQuery.isLoading,
    error: listQuery.error,
    createMutation,
    updateMutation,
    deleteMutation,
  };
}
