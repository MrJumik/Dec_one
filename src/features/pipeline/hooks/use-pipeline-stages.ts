"use client";

import { useMutation, useQuery, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";

import { usePermission } from "@/features/auth/context/permission-context";
import { isCandidateBaseId } from "@/features/candidates/constants/candidate-bases";
import { createDefaultPipelineStages } from "@/features/pipeline/constants/pipeline-stages";
import { localPipelineStageApi } from "@/features/pipeline/services/local-pipeline-stage-api.service";
import type { PipelineStageDefinition } from "@/features/pipeline/types/pipeline-stage.types";

export const pipelineStageKeys = {
  all: ["pipelineStages"] as const,
  list: (baseId: string, includeInactive: boolean) =>
    [...pipelineStageKeys.all, "list", baseId, includeInactive] as const,
};

interface SaveStagesVariables {
  baseId: string;
  stages: readonly PipelineStageDefinition[];
  seedOnlyIfEmpty?: boolean;
}

export interface UsePipelineStagesResult {
  stages: PipelineStageDefinition[];
  activeStages: PipelineStageDefinition[];
  isLoading: boolean;
  isError: boolean;
  save: UseMutationResult<PipelineStageDefinition[], Error, SaveStagesVariables>;
}

/**
 * Built-in stages introduced after a base had already been configured must
 * still appear for that base. They are inserted next to their predecessor so
 * the existing custom ordering is preserved.
 */
const NEW_BUILT_IN_STAGE_PREDECESSORS: Record<string, string> = {
  hm_interview: "interview",
  onboarding: "offer",
};

/** Existing custom stages that already represent a new built-in stage. */
const NEW_BUILT_IN_STAGE_LABELS: Record<string, readonly string[]> = {
  hm_interview: [
    "hm interview",
    "interview with hm",
    "співбесіда з hm",
    "співбесіда з менеджером",
  ],
  onboarding: ["onboarding", "оформлення"],
};

function hasEquivalentCustomStage(
  stages: PipelineStageDefinition[],
  builtInId: string
): boolean {
  const knownLabels = NEW_BUILT_IN_STAGE_LABELS[builtInId] ?? [];
  return stages.some((stage) => {
    if (stage.id === builtInId) return true;
    const label = stage.label.trim().toLocaleLowerCase();
    return knownLabels.includes(label);
  });
}

function withNewBuiltInStages(
  stages: PipelineStageDefinition[],
  defaults: PipelineStageDefinition[]
): PipelineStageDefinition[] {
  const result = [...stages];
  const seen = new Set(result.map((stage) => stage.id));

  for (const stage of defaults) {
    if (!(stage.id in NEW_BUILT_IN_STAGE_PREDECESSORS) || seen.has(stage.id)) {
      continue;
    }

    if (hasEquivalentCustomStage(result, stage.id)) {
      continue;
    }

    const predecessorId = NEW_BUILT_IN_STAGE_PREDECESSORS[stage.id];
    const predecessorIndex = result.findIndex(
      (candidate) => candidate.id === predecessorId
    );

    if (predecessorIndex >= 0) {
      result.splice(predecessorIndex + 1, 0, stage);
    } else {
      result.push(stage);
    }
    seen.add(stage.id);
  }

  return result;
}

export function usePipelineStages(
  baseId: string | null,
  includeInactive = true
): UsePipelineStagesResult {
  const canManage = usePermission("manage_pipeline_stages");
  const queryClient = useQueryClient();
  const seededBases = useRef(new Set<string>());

  const validBaseId = baseId && isCandidateBaseId(baseId) ? baseId : null;
  const queryKey = pipelineStageKeys.list(validBaseId ?? "", includeInactive);
  const query = useQuery({
    queryKey,
    queryFn: () => localPipelineStageApi.list(validBaseId as string, includeInactive),
    enabled: validBaseId !== null,
    staleTime: 30_000,
  });

  const defaults = useMemo(
    () => (validBaseId ? createDefaultPipelineStages(validBaseId) : []),
    [validBaseId]
  );

  const save = useMutation({
    mutationFn: ({ baseId: targetBaseId, stages, seedOnlyIfEmpty }: SaveStagesVariables) =>
      localPipelineStageApi.save(targetBaseId, stages, seedOnlyIfEmpty),
    onSuccess: (stages, variables) => {
      queryClient.setQueryData(pipelineStageKeys.list(variables.baseId, true), stages);
      void queryClient.invalidateQueries({ queryKey: pipelineStageKeys.all });
    },
  });

  useEffect(() => {
    if (!validBaseId || !canManage || seededBases.current.has(validBaseId)) return;
    if (query.isLoading || query.isError || !query.data || query.data.length > 0) return;

    seededBases.current.add(validBaseId);
    void save.mutateAsync({
      baseId: validBaseId,
      stages: defaults,
      seedOnlyIfEmpty: true,
    }).catch(() => undefined);
  }, [canManage, defaults, query.data, query.isError, query.isLoading, save, validBaseId]);

  const stages = useMemo(() => {
    const source = query.data && query.data.length > 0 ? query.data : defaults;
    const seen = new Set<string>();
    const deduped = source.filter((stage) => {
      if (seen.has(stage.id)) return false;
      seen.add(stage.id);
      return true;
    });

    return withNewBuiltInStages(deduped, defaults);
  }, [defaults, query.data]);
  const activeStages = useMemo(
    () => stages.filter((stage) => stage.isActive),
    [stages]
  );

  return {
    stages,
    activeStages,
    isLoading: query.isLoading,
    isError: query.isError,
    save,
  };
}
