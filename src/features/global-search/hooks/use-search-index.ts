"use client";

import { useMemo } from "react";

import { useApplicationsList } from "@/features/applications/hooks/use-applications";
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import { buildSearchIndex } from "@/features/global-search/services/search-index.service";
import { useScopedPositions } from "@/features/positions/hooks/use-scoped-positions";
import { usePositionsMetaStore } from "@/features/positions/stores/positions-meta.store";
import { useScopedTasks } from "@/features/tasks/hooks/use-scoped-tasks";
import { useUsersStore } from "@/features/users/stores/users.store";

function useSearchIndex() {
  const { candidates } = useCandidatesList();
  const { applications } = useApplicationsList();
  const positions = useScopedPositions();
  const tasks = useScopedTasks();
  const users = useUsersStore((state) => state.users);
  const departments = usePositionsMetaStore((state) => state.departments);

  return useMemo(
    () => buildSearchIndex({ candidates, applications, positions, tasks, users, departments }),
    [applications, candidates, departments, positions, tasks, users]
  );
}

export { useSearchIndex };
