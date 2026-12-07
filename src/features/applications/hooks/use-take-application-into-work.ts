"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import { applicationKeys } from "@/features/applications/constants/query-keys";
import { useApplicationsQuery } from "@/features/applications/hooks/use-applications";
import {
  invalidateApplicationQueries,
  takeApplicationIntoWork,
} from "@/features/applications/services/application.service";
import {
  canTakeIntoWork,
  mapUserToApplicationOwner,
} from "@/features/applications/services/application-ownership.service";
import { useApplicationSeenStore } from "@/features/applications/stores/application-seen.store";
import type { Application } from "@/features/applications/types/application.types";
import { useSession } from "@/features/auth/context/session-context";
import { syncApplicationInCache } from "@/lib/demo/sync-query-cache";

function patchApplicationList(
  applications: Application[] | undefined,
  applicationId: string,
  patch: Partial<Application>
): Application[] {
  if (!applications) {
    return [];
  }

  return applications.map((entry) =>
    entry.id === applicationId
      ? {
          ...entry,
          ...patch,
          owner: patch.owner !== undefined ? patch.owner : entry.owner,
        }
      : entry
  );
}

function useTakeApplicationIntoWork(applicationId: string) {
  const { session } = useSession();
  const currentUser = session?.user ?? null;
  const queryClient = useQueryClient();
  const markSeen = useApplicationSeenStore((state) => state.markSeen);
  const { data: applications } = useApplicationsQuery();

  const application = useMemo(
    () => applications?.find((entry) => entry.id === applicationId),
    [applicationId, applications]
  );

  const mutation = useMutation({
    mutationFn: async () => {
      if (!currentUser || !application) {
        throw new Error("Cannot take application into work");
      }

      const updated = await takeApplicationIntoWork(application, currentUser);
      if (!updated) {
        throw new Error("Application is already assigned");
      }

      return updated;
    },
    onMutate: async () => {
      if (!currentUser || !application) {
        return { previous: undefined as Application[] | undefined };
      }

      await queryClient.cancelQueries({ queryKey: applicationKeys.list() });

      const previous = queryClient.getQueryData<Application[]>(applicationKeys.list());
      const owner = mapUserToApplicationOwner(currentUser);
      const optimistic: Partial<Application> = {
        owner,
        status: "assigned",
        assignedAt: new Date().toISOString(),
        isNew: false,
      };

      queryClient.setQueryData<Application[]>(applicationKeys.list(), (current) =>
        patchApplicationList(current, applicationId, optimistic)
      );
      queryClient.setQueryData(applicationKeys.detail(applicationId), (current) =>
        current ? { ...current, ...optimistic, owner } : current
      );

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(applicationKeys.list(), context.previous);
      }
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<Application[]>(applicationKeys.list(), (current) =>
        patchApplicationList(current, applicationId, updated)
      );
      syncApplicationInCache(updated);
      markSeen(applicationId);
      invalidateApplicationQueries(queryClient);
      queryClient.setQueryData(applicationKeys.detail(applicationId), updated);
    },
  });

  const takeIntoWork = useCallback(async () => {
    try {
      await mutation.mutateAsync();
      return true;
    } catch {
      return false;
    }
  }, [mutation]);

  return {
    application,
    takeIntoWork,
    canTake: application ? canTakeIntoWork(application, currentUser) : false,
    isPending: mutation.isPending,
  };
}

export { useTakeApplicationIntoWork };
