"use client";

import { useMemo } from "react";

import { useApplicationsList } from "@/features/applications/hooks/use-applications";
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import { useScopedPositions } from "@/features/positions/hooks/use-scoped-positions";
import { useScopedTasks } from "@/features/tasks/hooks/use-scoped-tasks";
import type { WorkflowStatistics } from "@/features/workflow/types/workflow.types";
import { computeWorkflowStatistics } from "@/features/workflow/utils/compute-workflow-statistics";

/**
 * Derived workflow statistics from data already filtered by the current
 * user's data-access scopes. Never written back into a store.
 */
export function useWorkflowStatistics(): WorkflowStatistics {
  const positions = useScopedPositions();
  const tasks = useScopedTasks();
  const { candidates } = useCandidatesList();
  const { applications } = useApplicationsList();

  return useMemo(
    () =>
      computeWorkflowStatistics({
        candidates,
        positions,
        tasks,
        applications,
      }),
    [applications, candidates, positions, tasks]
  );
}
