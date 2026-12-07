"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { CandidateAvatar } from "@/components/shared/candidate-avatar";
import { StageBadge } from "@/features/candidates/components/stage-badge";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { useIsNewCandidate } from "@/hooks/use-is-new-candidate";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

interface PipelineListViewProps {
  candidates: Candidate[];
  selectedId: string | null;
  onSelect: (candidate: Candidate) => void;
  className?: string;
}

interface PipelineListRowProps {
  candidate: Candidate;
  isSelected: boolean;
  onSelect: (candidate: Candidate) => void;
}

function PipelineListRow({ candidate, isSelected, onSelect }: PipelineListRowProps) {
  const isNew = useIsNewCandidate(candidate.id, candidate.poolStatus);

  return (
    <TableRow
      className={cn("cursor-pointer transition-colors", isSelected && "bg-primary/5")}
      onClick={() => onSelect(candidate)}
    >
      <TableCell className="pl-5">
        <div className="flex items-center gap-3">
          <CandidateAvatar
            initials={candidate.initials}
            avatarDataUrl={candidate.avatarDataUrl}
            avatarUrl={candidate.avatarUrl}
            avatarColor={candidate.avatarColor}
            className="size-8 rounded-lg"
            fallbackClassName="rounded-lg text-[10px] font-semibold text-white"
            alt={candidate.fullName}
          />
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground">{candidate.fullName}</span>
            {isNew ? (
              <Badge className="rounded-md border-primary/30 bg-primary/15 px-1 py-0 text-[9px] font-bold text-primary uppercase">
                New
              </Badge>
            ) : null}
          </div>
        </div>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">{candidate.position}</TableCell>
      <TableCell>
        <StageBadge stage={candidate.stage} size="sm" />
      </TableCell>
      <TableCell className="text-sm text-foreground">{candidate.recruiter}</TableCell>
      <TableCell className="pr-5 text-sm text-muted-foreground">{candidate.phone}</TableCell>
    </TableRow>
  );
}

function PipelineListView({
  candidates,
  selectedId,
  onSelect,
  className,
}: PipelineListViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("pipeline.listView");
  const tLabels = useTranslations("common.labels");

  if (candidates.length === 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center",
          className
        )}
      >
        <p className="text-sm font-medium text-foreground">{t("emptyTitle")}</p>
        <p className="mt-1 text-xs text-muted-foreground">{t("emptyDescription")}</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "overflow-hidden rounded-2xl border border-border/80 bg-card/60 backdrop-blur-sm",
        className
      )}
    >
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-5">{tLabels("candidate")}</TableHead>
            <TableHead>{tLabels("position")}</TableHead>
            <TableHead>{tLabels("stage")}</TableHead>
            <TableHead>{tLabels("recruiter")}</TableHead>
            <TableHead className="pr-5">{tLabels("phone")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {candidates.map((candidate) => (
            <PipelineListRow
              key={candidate.id}
              candidate={candidate}
              isSelected={selectedId === candidate.id}
              onSelect={onSelect}
            />
          ))}
        </TableBody>
      </Table>
    </motion.div>
  );
}

export { PipelineListView };
