"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { candidateKeys } from "@/features/candidates/constants/query-keys";
import { useAccessibleBaseIds } from "@/features/candidates/hooks/use-candidate-bases";
import {
  fetchAllCandidates,
  fetchCandidateById,
  getCachedCandidates,
} from "@/features/candidates/services/candidate.service";
import { useCandidateExtensionsStore } from "@/features/candidates/stores/candidate-extensions.store";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { canAccessBase } from "@/features/candidates/utils/candidate-access";
import { candidateToScopeSubject } from "@/features/candidates/utils/candidate-scope";
import { mergeCandidateExtensions } from "@/features/candidates/utils/merge-candidate-extensions";
import { useWorkflowStore } from "@/features/workflow/stores/workflow.store";
import { useScopedItem, useScopedList } from "@/lib/access-control/hooks";
import type { GetAllCandidatesOptions } from "@/lib/local-db/candidate-db.types";
import { isDataQueryEnabled, isPresentationMode } from "@/lib/demo/config";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";

export function useCandidatesQuery(options: GetAllCandidatesOptions = {}) {
  return useQuery({
    queryKey: candidateKeys.list(options),
    queryFn: () => fetchAllCandidates(options),
    enabled: isDataQueryEnabled(),
  });
}

export function useCandidatesList(options: GetAllCandidatesOptions = {}): {
  candidates: Candidate[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
} {
  const hookAllowedBaseIds = useAccessibleBaseIds();
  const allowedBaseIds =
    options.allowedBaseIds !== undefined ? options.allowedBaseIds : hookAllowedBaseIds;
  const query = useCandidatesQuery({ ...options, allowedBaseIds });
  const revision = useWorkflowStore((state) => state.revision);
  const extensions = useCandidateExtensionsStore((state) => state.extensions);
  const baseId = options.baseId;

  const candidates = useMemo(() => {
    const useServerData = !isPresentationMode() || isLocalSqliteDriver();
    const list = useServerData
      ? (query.data ?? []).map(mergeCandidateExtensions)
      : getCachedCandidates();

    return list.filter(
      (candidate) =>
        canAccessBase(candidate.base, allowedBaseIds) &&
        (!baseId || candidate.base === baseId)
    );
    // `revision` and `extensions` are change signals for presentation-mode
    // data read from the query cache.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data, revision, extensions, allowedBaseIds, baseId]);

  const scopedCandidates = useScopedList(candidates, "candidates", candidateToScopeSubject);

  return {
    candidates: scopedCandidates,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: () => {
      void query.refetch();
    },
  };
}

export function useCandidateQuery(
  id: string,
  options: { allowedBaseIds?: string[] | null } = {}
) {
  return useQuery({
    queryKey: candidateKeys.detail(id),
    queryFn: () => fetchCandidateById(id, options),
    enabled: Boolean(id) && isDataQueryEnabled(),
  });
}

export function useCandidate(id: string): {
  candidate: Candidate | undefined;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
} {
  const accessibleBaseIds = useAccessibleBaseIds();
  const query = useCandidateQuery(id, { allowedBaseIds: accessibleBaseIds });
  const listQuery = useCandidatesQuery();

  const fromList = useMemo(
    () =>
      listQuery.data?.find(
        (entry) => entry.id === id && canAccessBase(entry.base, accessibleBaseIds)
      ),
    [accessibleBaseIds, id, listQuery.data]
  );

  const base = query.data ?? fromList;
  const extension = useCandidateExtensionsStore((state) => state.extensions[id]);

  const candidate = useMemo(
    () => (base ? mergeCandidateExtensions(base) : undefined),
    // `extension` is a change signal for the merged extension data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [base, extension]
  );
  const scopedCandidate = useScopedItem(candidate, "candidates", candidateToScopeSubject);

  return {
    candidate: scopedCandidate,
    isLoading: query.isLoading && !fromList,
    isError: query.isError,
    error: query.error,
    refetch: () => {
      void query.refetch();
      void listQuery.refetch();
    },
  };
}
