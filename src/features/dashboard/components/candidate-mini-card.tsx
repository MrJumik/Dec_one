"use client";

import { motion, useReducedMotion } from "framer-motion";

import { CandidateAvatar } from "@/components/shared/candidate-avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import type { RecentCandidate } from "@/features/dashboard/types/dashboard.types";

interface CandidateMiniCardProps {
  candidate: RecentCandidate;
}

function CandidateMiniCard({ candidate }: CandidateMiniCardProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      whileHover={prefersReducedMotion ? undefined : { x: 2 }}
      transition={{ duration: 0.15 }}
      className="flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 transition-colors duration-200 hover:border-border hover:bg-muted/30"
    >
      <CandidateAvatar
        initials={candidate.initials}
        avatarDataUrl={candidate.avatarDataUrl}
        avatarUrl={candidate.avatarUrl}
        avatarColor={candidate.avatarColor}
        className="size-9 shrink-0 rounded-lg"
        fallbackClassName="rounded-lg text-xs font-semibold text-white"
        alt={candidate.name}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-medium text-foreground">{candidate.name}</p>
          <span className="shrink-0 text-xs font-normal text-muted-foreground">
            {candidate.time}
          </span>
        </div>
        <p className="truncate text-xs font-normal text-muted-foreground">
          {candidate.position}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 sm:hidden">
          <StatusBadge status={candidate.status} size="sm" />
        </div>
      </div>

      <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
        <StatusBadge status={candidate.status} size="sm" />
      </div>
    </motion.div>
  );
}

export { CandidateMiniCard };
