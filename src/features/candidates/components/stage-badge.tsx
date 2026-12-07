"use client";

import { useTranslations } from "next-intl";

import {
  getStageStyle,
  STAGE_STYLES,
} from "@/features/candidates/constants/stage-display";
import { Badge } from "@/components/ui/badge";
import type { CandidateStage } from "@/features/candidates/types/candidate.types";
import { cn } from "@/lib/utils";

interface StageBadgeProps {
  stage: CandidateStage | string;
  size?: "default" | "sm" | "lg";
  className?: string;
}

function StageBadge({ stage, size = "default", className }: StageBadgeProps) {
  const t = useTranslations("stages");
  const config = getStageStyle(stage);
  const label = t.has(stage) ? t(stage) : stage;

  return (
    <Badge
      variant="outline"
      size={size}
      className={cn("gap-1.5 font-medium", config.className, className)}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", config.dotClass)} aria-hidden />
      {label}
    </Badge>
  );
}

function useStageConfig() {
  const t = useTranslations("stages");

  return {
    created: { label: t("created"), ...STAGE_STYLES.created },
    applied: { label: t("applied"), ...STAGE_STYLES.applied },
    interview: { label: t("interview"), ...STAGE_STYLES.interview },
    hm_interview: { label: t("hm_interview"), ...STAGE_STYLES.hm_interview },
    security_check: { label: t("security_check"), ...STAGE_STYLES.security_check },
    offer: { label: t("offer"), ...STAGE_STYLES.offer },
    onboarding: { label: t("onboarding"), ...STAGE_STYLES.onboarding },
    hired: { label: t("hired"), ...STAGE_STYLES.hired },
    rejected: { label: t("rejected"), ...STAGE_STYLES.rejected },
  } as const;
}

export { StageBadge, useStageConfig };
