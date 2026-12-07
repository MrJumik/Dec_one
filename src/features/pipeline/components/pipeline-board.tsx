"use client";

import { useCallback, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

import { DEFAULT_CANDIDATE_BASE_ID } from "@/features/candidates/constants/candidate-bases";
import { useCandidateSeenStore } from "@/features/candidates/stores/candidate-seen.store";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { CandidateStage } from "@/features/candidates/types/candidate.types";
import { mergeCandidateExtensions } from "@/features/candidates/utils/merge-candidate-extensions";
import { useWorkflowActions } from "@/features/workflow/hooks/use-workflow-actions";
import { PipelineCard } from "@/features/pipeline/components/pipeline-card";
import { PipelineColumn } from "@/features/pipeline/components/pipeline-column";
import {
  createDefaultPipelineStages,
  resolveStageDisplayLabel,
} from "@/features/pipeline/constants/pipeline-stages";
import {
  UNKNOWN_STAGE_ID,
  type PipelineStageDefinition,
} from "@/features/pipeline/types/pipeline-stage.types";
import { groupCandidatesByStage } from "@/features/pipeline/utils/pipeline-helpers";
import { updateDemoCandidate } from "@/lib/demo/demo-data.provider";
import { isPresentationMode } from "@/lib/demo/config";
import { syncCandidateInCache } from "@/lib/demo/sync-query-cache";

interface PipelineBoardProps {
  candidates: Candidate[];
  stages?: readonly PipelineStageDefinition[];
  selectedId: string | null;
  onSelect: (candidate: Candidate) => void;
  onCandidateUpdated?: (candidate: Candidate) => void;
}

function PipelineBoard({
  candidates,
  stages,
  selectedId,
  onSelect,
  onCandidateUpdated,
}: PipelineBoardProps) {
  const { updateCandidateStage } = useWorkflowActions();
  const markSeen = useCandidateSeenStore((state) => state.markSeen);
  const t = useTranslations("pipeline.toast");
  const tStages = useTranslations("stages");
  const [activeCandidate, setActiveCandidate] = useState<Candidate | null>(null);

  const baseId = candidates[0]?.base ?? DEFAULT_CANDIDATE_BASE_ID;
  const resolvedStages = useMemo(
    () =>
      stages && stages.length > 0
        ? stages
        : createDefaultPipelineStages(baseId),
    [baseId, stages]
  );
  const activeStages = useMemo(
    () => resolvedStages.filter((stage) => stage.isActive && stage.id !== UNKNOWN_STAGE_ID),
    [resolvedStages]
  );
  const activeStageIds = useMemo(
    () => new Set(activeStages.map((stage) => stage.id)),
    [activeStages]
  );
  const grouped = useMemo(
    () => groupCandidatesByStage(candidates, activeStages),
    [activeStages, candidates]
  );
  const unknownCandidates = useMemo(
    () => grouped[UNKNOWN_STAGE_ID] ?? [],
    [grouped]
  );
  const unknownStage = useMemo<PipelineStageDefinition>(
    () => ({
      id: UNKNOWN_STAGE_ID,
      baseId,
      label: [...new Set(unknownCandidates.map((candidate) => candidate.stage))]
        .map((stageId) => {
          const definition = resolvedStages.find((entry) => entry.id === stageId);
          return definition
            ? resolveStageDisplayLabel(
                definition,
                (key) => tStages(key as never),
                (key) => tStages.has(key as never)
              )
            : stageId;
        })
        .join(", "),
      sortOrder: activeStages.length,
      isActive: false,
      category: "custom",
    }),
    [activeStages.length, baseId, resolvedStages, tStages, unknownCandidates]
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const candidate = event.active.data.current?.candidate as Candidate | undefined;
    if (candidate) setActiveCandidate(candidate);
  }, []);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      setActiveCandidate(null);

      const { active, over } = event;
      if (!over) return;

      const candidateId = active.id as string;
      const candidate = candidates.find((c) => c.id === candidateId);
      if (!candidate) return;

      let targetStage: string | null = null;

      if (activeStageIds.has(String(over.id))) {
        targetStage = String(over.id);
      } else {
        const overCandidate = over.data.current?.candidate as Candidate | undefined;
        if (overCandidate && activeStageIds.has(overCandidate.stage)) {
          targetStage = overCandidate.stage;
        } else {
          const overStage = over.data.current?.stage;
          if (typeof overStage === "string" && activeStageIds.has(overStage)) {
            targetStage = overStage;
          }
        }
      }

      if (!targetStage || targetStage === candidate.stage) return;

      if (targetStage === "security_check") {
        const securityStatus = candidate.automation?.securityCheck?.status;
        if (securityStatus !== "created" && securityStatus !== "approved") {
          toast.error(t("securityRequired"));
          return;
        }
      }

      // Custom stage ids are persisted as opaque strings by the local driver.
      const stage = targetStage as CandidateStage;
      const optimistic = mergeCandidateExtensions({ ...candidate, stage });
      syncCandidateInCache(optimistic);

      if (isPresentationMode()) {
        updateDemoCandidate(candidateId, { stage });
      }

      markSeen(candidateId);

      try {
        await updateCandidateStage(candidateId, stage);
        toast.success(t("moved", { stage: tStages(stage) }));
      } catch {
        toast.error(t("moveFailed"));
      }
    },
    [activeStageIds, candidates, markSeen, updateCandidateStage, t, tStages]
  );

  const handleDragCancel = useCallback(() => {
    setActiveCandidate(null);
  }, []);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="overflow-x-auto pb-4">
        <div className="flex min-w-max gap-4">
          {activeStages.map((stage) => (
            <PipelineColumn
              key={stage.id}
              stage={stage}
              candidates={grouped[stage.id] ?? []}
              selectedId={selectedId}
              onSelect={onSelect}
              onCandidateUpdated={onCandidateUpdated}
            />
          ))}

          {unknownCandidates.length > 0 && (
            <PipelineColumn
              key={UNKNOWN_STAGE_ID}
              stage={unknownStage}
              candidates={unknownCandidates}
              selectedId={selectedId}
              onSelect={onSelect}
              onCandidateUpdated={onCandidateUpdated}
            />
          )}
        </div>
      </div>

      <DragOverlay dropAnimation={{ duration: 200, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }}>
        {activeCandidate ? (
          <PipelineCard candidate={activeCandidate} isOverlay />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

export { PipelineBoard };
