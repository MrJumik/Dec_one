"use client";

import { useQuery } from "@tanstack/react-query";

import { applicationKeys } from "@/features/applications/constants/query-keys";
import {
  fetchAllApplications,
  fetchApplicationById,
} from "@/features/applications/services/application.service";
import type { Application } from "@/features/applications/types/application.types";
import { applicationToScopeSubject } from "@/features/applications/utils/application-scope";
import { useScopedList } from "@/lib/access-control/hooks";
import { isDataQueryEnabled } from "@/lib/demo/config";

export function useApplicationsQuery() {
  return useQuery({
    queryKey: applicationKeys.list(),
    queryFn: () => fetchAllApplications(),
    enabled: isDataQueryEnabled(),
  });
}

export function useApplicationsList(): {
  applications: Application[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
} {
  const query = useApplicationsQuery();
  const applications = useScopedList(
    query.data ?? [],
    "applications",
    applicationToScopeSubject
  );

  return {
    applications,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: () => {
      void query.refetch();
    },
  };
}

export function useApplicationQuery(id: string) {
  return useQuery({
    queryKey: applicationKeys.detail(id),
    queryFn: () => fetchApplicationById(id),
    enabled: Boolean(id) && isDataQueryEnabled(),
  });
}
