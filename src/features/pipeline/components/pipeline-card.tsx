"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  CopyIcon,
  ExternalLinkIcon,
  FileTextIcon,
  ClockIcon,
  Loader2Icon,
  UserPlusIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

import { CandidateAvatar } from "@/components/shared/candidate-avatar";
import { DuplicateIndicator } from "@/components/shared/duplicate-indicator";
import { useTakeCandidateIntoWork } from "@/features/candidates/hooks/use-take-candidate-into-work";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { copyToClipboard } from "@/features/candidates/utils/clipboard";
import { ROUTES } from "@/lib/constants/routes";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useIsNewCandidate } from "@/hooks/use-is-new-candidate";
import { useRelativeTimeLabel } from "@/hooks/use-relative-time-label";
import { cn } from "@/lib/utils";

interface PipelineCardProps {
  candidate: Candidate;
  isSelected?: boolean;
  isDragging?: boolean;
  isOverlay?: boolean;
  onSelect?: (candidate: Candidate) => void;
  onCandidateUpdated?: (candidate: Candidate) => void;
  className?: string;
}

function PipelineCard({
  candidate,
  isSelected = false,
  isDragging = false,
  isOverlay = false,
  onSelect,
  onCandidateUpdated,
  className,
}: PipelineCardProps) {
  const tCard = useTranslations("pipeline.card");
  const tAssignment = useTranslations("candidates.assignment");
  const tCopy = useTranslations("common.copy");
  const tToast = useTranslations("toast");
  const tLabels = useTranslations("common.labels");
  const { takeIntoWork, canTake, isPending } = useTakeCandidateIntoWork();

  const showTakeIntoWork = canTake(candidate) && !isOverlay;
  const takingIntoWork = isPending(candidate.id);

  const handleCopy = async (text: string, label: string) => {
    const ok = await copyToClipboard(text);
    if (ok) toast.success(tCopy("nameCopied", { label }));
    else toast.error(tToast("copyFailed"));
  };

  const handleSelect = () => {
    onSelect?.(candidate);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) {
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleSelect();
    }
  };

  const handleTakeIntoWork = async (event: React.MouseEvent) => {
    event.stopPropagation();
    const updated = await takeIntoWork(candidate);
    if (updated) {
      onCandidateUpdated?.(updated);
    }
  };

  const activityDate =
    candidate.timeline.length === 0
      ? candidate.createdAt
      : [...candidate.timeline].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        )[0].date;
  const isNew = useIsNewCandidate(candidate.id, candidate.poolStatus);
  const lastActivity = useRelativeTimeLabel(activityDate);
  const docCount = candidate.documents.length;
  const hasCv = docCount > 0;

  return (
    <motion.div
      layout={!isOverlay}
      initial={false}
      animate={{
        scale: isDragging && !isOverlay ? 0.98 : 1,
        opacity: isDragging && !isOverlay ? 0.4 : 1,
      }}
      whileHover={isOverlay ? undefined : { y: -2 }}
      transition={{ duration: 0.15 }}
      className={cn(
        "group relative cursor-pointer rounded-xl border border-border/80 bg-card/90 p-3.5 shadow-sm backdrop-blur-sm",
        isSelected && "border-primary/50 ring-2 ring-primary/20",
        isOverlay && "cursor-grabbing shadow-xl ring-2 ring-primary/30",
        className
      )}
      tabIndex={isOverlay ? undefined : 0}
      aria-label={`${candidate.fullName}, ${candidate.position}`}
      onClick={handleSelect}
      onKeyDown={handleKeyDown}
    >
      <div className="space-y-3">
        <div className="flex items-start gap-2.5">
          <CandidateAvatar
            initials={candidate.initials}
            avatarDataUrl={candidate.avatarDataUrl}
            avatarUrl={candidate.avatarUrl}
            avatarColor={candidate.avatarColor}
            className="size-9 shrink-0 rounded-lg"
            fallbackClassName="rounded-lg text-xs font-semibold text-white"
            alt={candidate.fullName}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h4 className="truncate text-sm font-semibold text-foreground">
                {candidate.fullName}
              </h4>
              {isNew && (
                <Badge className="rounded-md border-primary/30 bg-primary/15 px-1.5 py-0 text-[9px] font-bold tracking-wider text-primary uppercase">
                  {tLabels("new")}
                </Badge>
              )}
              <DuplicateIndicator candidate={candidate} size="sm" />
            </div>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {candidate.fullNameEn}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{candidate.position}</p>
          </div>
        </div>

        <p className="text-xs font-medium text-foreground/80">{candidate.phone}</p>

        {showTakeIntoWork ? (
          <Button
            size="sm"
            className="h-8 w-full rounded-lg text-xs"
            disabled={takingIntoWork}
            onClick={(event) => void handleTakeIntoWork(event)}
          >
            {takingIntoWork ? (
              <Loader2Icon className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <UserPlusIcon className="size-3.5" aria-hidden />
            )}
            {tAssignment("takeIntoWork")}
          </Button>
        ) : null}

        <div className="space-y-1.5 border-t border-border/60 pt-2.5">
          <p className="truncate text-[11px] text-muted-foreground">
            <span className="font-medium text-foreground/70">{candidate.recruiter}</span>
          </p>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
              <ClockIcon className="size-3 shrink-0" aria-hidden />
              {lastActivity}
            </span>
            {hasCv && (
              <span className="inline-flex items-center gap-1 rounded-md bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                <FileTextIcon className="size-3" aria-hidden />
                {tCard("cv")} · {tCard("docCount", { count: docCount })}
              </span>
            )}
          </div>
        </div>
      </div>

      <div
        className={cn(
          "absolute inset-x-0 bottom-0 flex translate-y-1 items-center justify-center gap-1 rounded-b-xl border-t border-border/60 bg-card/95 px-2 py-2 opacity-0 backdrop-blur-sm transition-all duration-200",
          "group-hover:translate-y-0 group-hover:opacity-100",
          isOverlay && "hidden"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <Link
          href={ROUTES.CANDIDATE(candidate.id)}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "h-7 flex-1 rounded-lg px-2 text-[11px]"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <ExternalLinkIcon className="size-3" aria-hidden />
          {tCopy("openProfile")}
        </Link>
        <button
          type="button"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "h-7 rounded-lg px-2 text-[11px]"
          )}
          onClick={() => void handleCopy(candidate.phone, tCopy("phone"))}
        >
          <CopyIcon className="size-3" aria-hidden />
        </button>
        <button
          type="button"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "h-7 rounded-lg px-2 text-[11px]"
          )}
          onClick={() => void handleCopy(candidate.fullName, tCopy("name"))}
        >
          {tCopy("copy")}
        </button>
      </div>
    </motion.div>
  );
}

export { PipelineCard };
