"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import type { Candidate } from "@/features/candidates/types/candidate.types";
import { PipelineCard } from "@/features/pipeline/components/pipeline-card";

interface SortablePipelineCardProps {
  candidate: Candidate;
  isSelected: boolean;
  onSelect: (candidate: Candidate) => void;
  onCandidateUpdated?: (candidate: Candidate) => void;
}

function SortablePipelineCard({
  candidate,
  isSelected,
  onSelect,
  onCandidateUpdated,
}: SortablePipelineCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: candidate.id,
    data: { type: "card", candidate, stage: candidate.stage },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
      <PipelineCard
        candidate={candidate}
        isSelected={isSelected}
        isDragging={isDragging}
        onSelect={onSelect}
        onCandidateUpdated={onCandidateUpdated}
      />
    </div>
  );
}

export { SortablePipelineCard };
