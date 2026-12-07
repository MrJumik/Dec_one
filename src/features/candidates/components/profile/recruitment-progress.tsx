"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BanIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CANDIDATE_REJECTION_REASONS,
  type CandidateRejectionReasonId,
} from "@/features/candidates/constants/rejection-reasons";
import type { CandidateInteraction } from "@/features/candidates/types/candidate-interaction.types";
import type { CandidateStage } from "@/features/candidates/types/candidate.types";
import { PROGRESS_STAGES } from "@/features/candidates/types/candidate.types";
import { useRelativeTimeLabel } from "@/hooks/use-relative-time-label";
import { cn } from "@/lib/utils";

const VISIBLE_STAGE_HISTORY = 6;

interface RecruitmentProgressProps {
  currentStage: CandidateStage;
  interactions?: readonly CandidateInteraction[];
  canChangeStage?: boolean;
  isUpdatingStage?: boolean;
  onStageChange?: (stage: CandidateStage) => void;
  onReject?: (reason: { id: CandidateRejectionReasonId; label: string }) => void;
  className?: string;
}

function StageHistoryEntry({
  interaction,
  fromLabel,
  toLabel,
}: {
  interaction: CandidateInteraction;
  fromLabel: string;
  toLabel: string;
}) {
  const locale = useLocale();
  const timeLabel = useRelativeTimeLabel(interaction.createdAt, { locale });

  return (
    <li className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border/70 bg-muted/30 px-2 py-1 text-[11px] leading-none">
      <span className="truncate font-medium text-muted-foreground">{fromLabel}</span>
      <ArrowRight className="size-3 shrink-0 text-muted-foreground/70" aria-hidden />
      <span className="truncate font-semibold text-primary">{toLabel}</span>
      <span className="shrink-0 text-muted-foreground/80">· {timeLabel}</span>
    </li>
  );
}

function RecruitmentProgress({
  currentStage,
  interactions = [],
  canChangeStage = true,
  isUpdatingStage = false,
  onStageChange,
  onReject,
  className,
}: RecruitmentProgressProps) {
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("stages");
  const tProfile = useTranslations("candidates.profile");
  const tReject = useTranslations("candidates.profile.rejection");
  const [hoveredStage, setHoveredStage] = useState<CandidateStage | null>(null);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  const isRejected = currentStage === "rejected";
  const currentIndex = isRejected ? -1 : PROGRESS_STAGES.indexOf(currentStage);
  const isProgressStage = currentIndex >= 0;
  const interactive = Boolean(onStageChange) && canChangeStage && !isUpdatingStage;

  const stageLabel = (stage: CandidateStage | null | undefined): string => {
    if (!stage) return "—";
    return t.has(stage as never) ? t(stage as never) : stage;
  };

  const steps = PROGRESS_STAGES.map((stage, index) => ({
    stage,
    label: stageLabel(stage),
    isComplete: index < currentIndex,
    isCurrent: index === currentIndex,
  }));
  const currentLabel = isProgressStage ? steps[currentIndex].label : stageLabel(currentStage);
  const completedCount = Math.max(currentIndex, 0);

  const fullStageHistory = interactions
    .filter((interaction) => interaction.type === "stage_changed" && interaction.toStage)
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime());
  const hasHiddenHistory = fullStageHistory.length > VISIBLE_STAGE_HISTORY;
  const stageHistory =
    hasHiddenHistory && !historyExpanded
      ? fullStageHistory.slice(0, VISIBLE_STAGE_HISTORY)
      : fullStageHistory;
  const hiddenCount = fullStageHistory.length - VISIBLE_STAGE_HISTORY;

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn("w-full space-y-2.5", className)}
    >
      {stageHistory.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {tProfile("stageHistory")}
            </span>
          </div>
          <ol className="flex flex-wrap gap-1.5">
            {stageHistory.map((interaction) => (
              <StageHistoryEntry
                key={interaction.id}
                interaction={interaction}
                fromLabel={stageLabel(interaction.fromStage)}
                toLabel={stageLabel(interaction.toStage ?? interaction.stage)}
              />
            ))}
          </ol>
          {hasHiddenHistory && (
            <button
              type="button"
              className="text-[11px] font-medium text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
              onClick={() => setHistoryExpanded((value) => !value)}
            >
              {historyExpanded
                ? tProfile("stageHistoryShowLess")
                : tProfile("stageHistoryHidden", { count: hiddenCount })}
            </button>
          )}
        </div>
      )}

      <div className="rounded-xl border border-border bg-card px-3 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={cn(
                "size-2 shrink-0 rounded-full",
                isRejected ? "bg-destructive" : isProgressStage ? "bg-primary" : "bg-muted-foreground/50"
              )}
              aria-hidden
            />
            <span
              className={cn(
                "truncate text-sm font-medium",
                isRejected
                  ? "text-destructive"
                  : isProgressStage
                    ? "text-primary"
                    : "text-muted-foreground"
              )}
            >
              {isRejected ? tProfile("rejected") : currentLabel}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {onReject && !isRejected && (
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1 rounded-lg border-destructive/40 px-2 text-[11px] text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setRejectOpen(true)}
              >
                <BanIcon className="size-3" aria-hidden />
                {tReject("button")}
              </Button>
            )}
            <span className="text-xs text-muted-foreground">
              {completedCount}/{steps.length} {tProfile("completed")}
            </span>
          </div>
        </div>

        <ol className="mt-2 flex items-center gap-1" aria-label={tProfile("sections.recruitmentProgress.title")}>
          {steps.map((step) => (
            <li key={step.stage} className="group relative min-w-0 flex-1">
              <div className="pointer-events-none absolute -top-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-[10px] font-medium text-popover-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                {step.label}
              </div>
              <button
                type="button"
                aria-current={step.isCurrent ? "step" : undefined}
                aria-label={
                  step.isCurrent
                    ? `${tProfile("current")}: ${step.label}`
                    : `${step.label}${interactive ? ` — ${tProfile("stageMoveHint")}` : ""}`
                }
                title={interactive ? tProfile("stageMoveHint") : step.label}
                disabled={!interactive || step.isCurrent}
                onMouseEnter={() => setHoveredStage(step.stage)}
                onMouseLeave={() => setHoveredStage((current) => (current === step.stage ? null : current))}
                onFocus={() => setHoveredStage(step.stage)}
                onBlur={() => setHoveredStage((current) => (current === step.stage ? null : current))}
                onClick={() => onStageChange?.(step.stage)}
                className={cn(
                  "block h-2.5 w-full rounded-full transition-[background-color,height,transform,opacity] duration-150 origin-center",
                  step.isComplete && "bg-primary/55",
                  step.isCurrent && "bg-primary",
                  !step.isComplete && !step.isCurrent && "bg-muted",
                  interactive && !step.isCurrent
                    ? "cursor-pointer hover:h-3 hover:scale-y-110 hover:bg-primary/40 focus-visible:h-3 focus-visible:scale-y-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    : "cursor-default",
                  hoveredStage === step.stage && "scale-y-110",
                  isUpdatingStage && "opacity-60"
                )}
              >
                <span className="sr-only">
                  {step.label}:{" "}
                  {step.isComplete
                    ? tProfile("completed")
                    : step.isCurrent
                      ? `${tProfile("current")}: ${step.label}`
                      : step.label}
                </span>
              </button>
            </li>
          ))}
        </ol>

        {interactive && (
          <p className="mt-2 text-[10px] text-muted-foreground">{tProfile("stageMoveHint")}</p>
        )}
      </div>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tReject("title")}</DialogTitle>
            <DialogDescription>{tReject("description")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            {CANDIDATE_REJECTION_REASONS.map((reason) => (
              <Button
                key={reason.id}
                variant="outline"
                className="justify-start rounded-xl border-border/80 text-left font-medium"
                onClick={() => {
                  setRejectOpen(false);
                  onReject?.({
                    id: reason.id,
                    label: tReject(`reasons.${reason.labelKey}`),
                  });
                }}
              >
                {tReject(`reasons.${reason.labelKey}`)}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

export { RecruitmentProgress };
