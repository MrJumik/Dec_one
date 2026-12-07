"use client";

import Link from "next/link";
import { ExternalLinkIcon } from "lucide-react";

import { CandidateAvatar } from "@/components/shared/candidate-avatar";
import { StageBadge } from "@/features/candidates/components/stage-badge";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { ROUTES } from "@/lib/constants/routes";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PositionCandidatesSectionProps {
  candidates: Candidate[];
  className?: string;
}

function PositionCandidatesSection({
  candidates,
  className,
}: PositionCandidatesSectionProps) {
  if (candidates.length === 0) {
    return (
      <p className={cn("text-sm text-muted-foreground", className)}>
        No candidates assigned to this position yet.
      </p>
    );
  }

  return (
    <div className={cn("space-y-2", className)}>
      {candidates.map((candidate) => (
        <div
          key={candidate.id}
          className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 bg-card/40 px-3 py-2.5 transition-colors hover:border-border hover:bg-card/70"
        >
          <CandidateAvatar
            initials={candidate.initials}
            avatarDataUrl={candidate.avatarDataUrl}
            avatarUrl={candidate.avatarUrl}
            avatarColor={candidate.avatarColor}
            className="size-9 rounded-lg"
            fallbackClassName="rounded-lg text-xs font-semibold text-white"
            alt={candidate.fullName}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{candidate.fullName}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <StageBadge stage={candidate.stage} size="sm" />
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg"
            render={<Link href={ROUTES.CANDIDATE(candidate.id)} />}
          >
            <ExternalLinkIcon className="size-3.5" aria-hidden />
            Open Candidate
          </Button>
        </div>
      ))}
    </div>
  );
}

export { PositionCandidatesSection };
