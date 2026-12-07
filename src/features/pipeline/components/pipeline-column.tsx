"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import type { Candidate } from "@/features/candidates/types/candidate.types";
import {
  getStageVisual,
  resolveStageDisplayLabel,
} from "@/features/pipeline/constants/pipeline-stages";
import type { PipelineStageDefinition } from "@/features/pipeline/types/pipeline-stage.types";
import { cn } from "@/lib/utils";

import { SortablePipelineCard } from "./sortable-pipeline-card";

interface PipelineColumnProps {
  stage: PipelineStageDefinition;
  candidates: Candidate[];
  selectedId: string | null;
  onSelect: (candidate: Candidate) => void;
  onCandidateUpdated?: (candidate: Candidate) => void;
}

function PipelineColumn({
  stage,
  candidates,
  selectedId,
  onSelect,
  onCandidateUpdated,
}: PipelineColumnProps) {
  const prefersReducedMotion = useReducedMotion();
  const tStages = useTranslations("stages");
  const visual = getStageVisual(stage);
  const label = resolveStageDisplayLabel(
    stage,
    (key) => tStages(key as never),
    (key) => tStages.has(key as never)
  );

  const { setNodeRef, isOver } = useDroppable({
    id: stage.id,
    data: { type: "column", stage: stage.id },
  });

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex w-[280px] shrink-0 flex-col"
    >
      <div
        className={cn(
          "mb-3 flex items-center justify-between rounded-xl border px-3 py-2.5",
          visual.accentClass
        )}
      >
        <div className="flex items-center gap-2">
          <span className={cn("size-2 rounded-full", visual.dotClass)} aria-hidden />
          <h3 className="text-sm font-semibold text-foreground">{label}</h3>
        </div>
        <span className="rounded-md bg-background/60 px-2 py-0.5 text-xs font-bold tabular-nums text-muted-foreground">
          {candidates.length}
        </span>
      </div>

      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-[420px] flex-1 flex-col gap-2.5 rounded-2xl border border-dashed p-2 transition-colors duration-200",
          isOver
            ? "border-primary/50 bg-primary/5"
            : "border-border/60 bg-muted/10"
        )}
      >
        <SortableContext items={candidates.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          {candidates.map((candidate) => (
            <SortablePipelineCard
              key={candidate.id}
              candidate={candidate}
              isSelected={selectedId === candidate.id}
              onSelect={onSelect}
              onCandidateUpdated={onCandidateUpdated}
            />
          ))}
        </SortableContext>

        {candidates.length === 0 && (
          <div className="flex flex-1 items-center justify-center px-4 py-8">
            <p className="text-center text-xs text-muted-foreground">
              Drop candidates here
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export { PipelineColumn };
