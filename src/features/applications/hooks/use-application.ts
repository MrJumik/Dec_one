"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import { useApplicationQuery, useApplicationsQuery } from "@/features/applications/hooks/use-applications";
import { useTakeApplicationIntoWork } from "@/features/applications/hooks/use-take-application-into-work";
import {
  invalidateApplicationQueries,
  recordApplicationDecision,
  reassignApplicationOwner,
} from "@/features/applications/services/application.service";
import {
  isOwnedByCurrentUser,
  shouldShowProcessingInfo,
} from "@/features/applications/services/application-ownership.service";
import type { ApplicationOwner } from "@/features/applications/types/application.types";
import type { RecruiterDecisionAction } from "@/features/applications/types/application.types";
import { applicationToScopeSubject } from "@/features/applications/utils/application-scope";
import { getAIAnalysisForApplication } from "@/features/applications/constants/ai-analysis.defaults";
import { usePermission } from "@/features/auth/context/permission-context";
import { useSession } from "@/features/auth/context/session-context";
import { useScopedItem } from "@/lib/access-control/hooks";
import { syncApplicationInCache } from "@/lib/demo/sync-query-cache";

function useApplication(applicationId: string) {
  const { session } = useSession();
  const canReassign = usePermission("assign_candidate_owner");
  const currentUser = session?.user ?? null;
  const queryClient = useQueryClient();
  const listQuery = useApplicationsQuery();
  const detailQuery = useApplicationQuery(applicationId);

  const fromList = useScopedItem(
    listQuery.data?.find((app) => app.id === applicationId),
    "applications",
    applicationToScopeSubject
  );
  const scopedDetail = useScopedItem(
    detailQuery.data,
    "applications",
    applicationToScopeSubject
  );

  const application = useMemo(() => {
    if (!fromList && !scopedDetail) {
      return undefined;
    }

    if (!fromList) {
      return scopedDetail;
    }

    if (!scopedDetail) {
      return fromList;
    }

    if (fromList.owner && !scopedDetail.owner) {
      return fromList;
    }

    if (!fromList.owner && scopedDetail.owner) {
      return scopedDetail;
    }

    if (fromList.assignedAt && scopedDetail.assignedAt) {
      return fromList.assignedAt >= scopedDetail.assignedAt ? fromList : scopedDetail;
    }

    return fromList;
  }, [fromList, scopedDetail]);

  const {
    takeIntoWork,
    canTake,
    isPending: isTakingIntoWork,
  } = useTakeApplicationIntoWork(applicationId);

  const reassignMutation = useMutation({
    mutationFn: async (owner: ApplicationOwner) => {
      if (!canReassign) {
        throw new Error("Forbidden");
      }
      await reassignApplicationOwner(applicationId, owner);
    },
    onSuccess: () => {
      invalidateApplicationQueries(queryClient);
    },
  });

  const decisionMutation = useMutation({
    mutationFn: async (action: RecruiterDecisionAction) => {
      await recordApplicationDecision(applicationId, action);
    },
    onSuccess: () => {
      invalidateApplicationQueries(queryClient);
    },
  });

  const handleReassign = useCallback(
    (owner: ApplicationOwner) => {
      if (!currentUser || !canReassign) {
        return;
      }

      void reassignMutation.mutateAsync(owner).then(() => {
        const current = fromList ?? scopedDetail;
        if (current) {
          const updated = {
            ...current,
            owner,
            status: "assigned" as const,
            assignedAt: new Date().toISOString(),
            isNew: false,
          };
          syncApplicationInCache(updated);
        }
      });
    },
    [canReassign, currentUser, fromList, reassignMutation, scopedDetail]
  );

  const resolvedApplication = application ?? fromList ?? scopedDetail;

  return {
    application: resolvedApplication,
    analysis: getAIAnalysisForApplication(applicationId),
    currentUser,
    isLoading: detailQuery.isLoading && listQuery.isLoading && !resolvedApplication,
    canTake: resolvedApplication ? canTake : false,
    canReassign,
    isOwnedByCurrentUser: resolvedApplication
      ? isOwnedByCurrentUser(resolvedApplication, currentUser)
      : false,
    showProcessingInfo: resolvedApplication
      ? shouldShowProcessingInfo(resolvedApplication, currentUser)
      : false,
    takeIntoWork,
    reassign: handleReassign,
    recordDecision: (action: RecruiterDecisionAction) => {
      void decisionMutation.mutateAsync(action);
    },
    isTakingIntoWork,
  };
}

export { useApplication };
