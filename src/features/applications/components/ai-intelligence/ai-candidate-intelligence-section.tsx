"use client";

import { format } from "date-fns";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  CircleIcon,
  SparklesIcon,
  UserCheckIcon,
  UserPlusIcon,
  UserXIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CircularProgress } from "@/features/applications/components/ai-intelligence/circular-progress";
import { StarRating } from "@/features/applications/components/ai-intelligence/star-rating";
import type { CandidateAIAnalysis } from "@/features/applications/types/ai-analysis.types";
import type { RecruiterDecisionAction } from "@/features/applications/types/application.types";
import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import { fadeIn, staggerContainer, staggerItem } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";

interface AICandidateIntelligenceSectionProps {
  analysis: CandidateAIAnalysis;
  onDecision: (action: RecruiterDecisionAction) => void;
}

const RECOMMENDATION_STYLES = {
  highly_recommended: {
    card: "border-success/40 bg-success/10",
    badge: "bg-success/20 text-success",
    glow: "shadow-[0_0_40px_-12px_rgba(34,197,94,0.45)]",
  },
  recommended: {
    card: "border-primary/40 bg-primary/10",
    badge: "bg-primary/20 text-primary",
    glow: "shadow-[0_0_40px_-12px_rgba(255,90,31,0.35)]",
  },
  needs_manual_review: {
    card: "border-warning/40 bg-warning/10",
    badge: "bg-warning/20 text-warning",
    glow: "shadow-[0_0_40px_-12px_rgba(234,179,8,0.35)]",
  },
  not_recommended: {
    card: "border-destructive/40 bg-destructive/10",
    badge: "bg-destructive/20 text-destructive",
    glow: "shadow-[0_0_40px_-12px_rgba(239,68,68,0.35)]",
  },
} as const;

const AVAILABILITY_STYLES = {
  ready_immediately: "border-success/30 bg-success/10 text-success",
  two_weeks: "border-info/30 bg-info/10 text-info",
  one_month: "border-warning/30 bg-warning/10 text-warning",
  negotiable: "border-border bg-muted/30 text-muted-foreground",
} as const;

function AICandidateIntelligenceSection({
  analysis,
  onDecision,
}: AICandidateIntelligenceSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("applications.aiIntelligence");
  const recommendationStyle = RECOMMENDATION_STYLES[analysis.recommendation];

  const handleDecision = (action: RecruiterDecisionAction) => {
    onDecision(action);
    toast.success(t(`decisionToast.${action}`));
  };

  return (
    <ProfileSection
      title={t("title")}
      description={t("description")}
      className="overflow-hidden"
    >
      <motion.div
        className="space-y-6"
        initial={prefersReducedMotion ? false : "initial"}
        animate={prefersReducedMotion ? undefined : "animate"}
        variants={staggerContainer}
      >
        <motion.div variants={staggerItem}>
          <div
            className={cn(
              "rounded-2xl border p-6 md:p-8",
              recommendationStyle.card,
              recommendationStyle.glow
            )}
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-background/40">
                  <SparklesIcon className="size-6 text-primary" aria-hidden />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {t("overallRecommendation")}
                  </p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                    {t(`recommendation.${analysis.recommendation}`)}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "inline-flex w-fit rounded-xl px-4 py-2 text-sm font-semibold",
                  recommendationStyle.badge
                )}
              >
                {t(`recommendation.${analysis.recommendation}`)}
              </span>
            </div>
          </div>
        </motion.div>

        <div className="grid gap-4 lg:grid-cols-2">
          <motion.div
            variants={staggerItem}
            className="rounded-2xl border border-border/80 bg-card/50 p-6 transition-colors hover:bg-card/70"
          >
            <p className="text-sm font-semibold text-foreground">{t("technicalMatch")}</p>
            <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-8">
              <CircularProgress
                value={analysis.technicalMatchScore}
                indicatorClassName={
                  analysis.technicalMatchScore >= 90
                    ? "stroke-success"
                    : analysis.technicalMatchScore >= 75
                      ? "stroke-primary"
                      : analysis.technicalMatchScore >= 60
                        ? "stroke-warning"
                        : "stroke-destructive"
                }
              />
              <div className="text-center sm:text-left">
                <p className="text-3xl font-bold tabular-nums text-foreground">
                  {analysis.technicalMatchScore}%
                </p>
                <p className="mt-1 text-sm font-medium text-muted-foreground">
                  {t(`matchLevel.${analysis.technicalMatchLevel}`)}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            variants={staggerItem}
            className="rounded-2xl border border-border/80 bg-card/50 p-6 transition-colors hover:bg-card/70"
          >
            <p className="text-sm font-semibold text-foreground">{t("confidenceScore")}</p>
            <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-8">
              <CircularProgress
                value={analysis.confidenceScore}
                size={100}
                strokeWidth={8}
                indicatorClassName="stroke-info"
              />
              <div className="text-center sm:text-left">
                <p className="text-3xl font-bold tabular-nums text-foreground">
                  {analysis.confidenceScore}%
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t(`confidence.${analysis.confidenceExplanationKey}`)}
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        <motion.div variants={staggerItem}>
          <p className="mb-3 text-sm font-semibold text-foreground">{t("skillsAnalysis")}</p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {analysis.skills.map((skill) => (
              <motion.div
                key={skill.id}
                whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                className="rounded-xl border border-border/70 bg-muted/20 px-4 py-3 transition-colors hover:border-border hover:bg-muted/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {t(`skills.${skill.nameKey}`)}
                  </p>
                  <StarRating rating={skill.rating} maxRating={skill.maxRating ?? 5} />
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <div className="grid gap-4 lg:grid-cols-2">
          <motion.div
            variants={staggerItem}
            className="rounded-2xl border border-border/80 bg-card/50 p-6 transition-colors hover:bg-card/70"
          >
            <p className="text-sm font-semibold text-foreground">{t("experienceSummary")}</p>
            <ul className="mt-4 space-y-2">
              {analysis.experienceSummaryKeys.map((key) => (
                <li key={key} className="flex items-start gap-2 text-sm text-foreground">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                  {t(`experience.${key}`)}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            variants={staggerItem}
            className="rounded-2xl border border-border/80 bg-card/50 p-6 transition-colors hover:bg-card/70"
          >
            <p className="text-sm font-semibold text-foreground">{t("availability")}</p>
            <div className="mt-4">
              <span
                className={cn(
                  "inline-flex rounded-xl border px-4 py-2 text-sm font-semibold",
                  AVAILABILITY_STYLES[analysis.availability]
                )}
              >
                {t(`availabilityOptions.${analysis.availability}`)}
              </span>
            </div>
          </motion.div>
        </div>

        <motion.div
          variants={staggerItem}
          className="rounded-2xl border border-primary/20 bg-primary/5 p-6"
        >
          <p className="text-sm font-semibold text-foreground">{t("aiNotes")}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {t(`notes.${analysis.notesKey}`)}
          </p>
        </motion.div>

        <motion.div variants={staggerItem}>
          <p className="mb-3 text-sm font-semibold text-foreground">{t("aiTimeline")}</p>
          <div className="rounded-2xl border border-border/80 bg-card/50 p-5">
            <ol className="space-y-4">
              {analysis.timeline.map((step, index) => (
                <li key={step.id} className="flex items-start gap-4">
                  <div className="flex flex-col items-center">
                    {step.isComplete ? (
                      <CheckCircle2Icon className="size-5 text-success" aria-hidden />
                    ) : (
                      <CircleIcon className="size-5 text-muted-foreground" aria-hidden />
                    )}
                    {index < analysis.timeline.length - 1 ? (
                      <div className="mt-1 h-full min-h-6 w-px bg-border" aria-hidden />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="text-sm font-medium text-foreground">
                      {t(`timeline.${step.labelKey}`)}
                    </p>
                    {step.isComplete ? (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {format(new Date(step.completedAt), "PPp")}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </motion.div>

        <motion.div
          variants={fadeIn}
          className="rounded-2xl border border-border/80 bg-card/60 p-5 md:p-6"
        >
          <p className="text-sm font-semibold text-foreground">{t("recruiterDecision")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("recruiterDecisionHint")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button className="rounded-xl" onClick={() => handleDecision("approve")}>
              <UserCheckIcon className="size-4" aria-hidden />
              {t("decisions.approve")}
            </Button>
            <Button
              variant="destructive"
              className="rounded-xl"
              onClick={() => handleDecision("reject")}
            >
              <UserXIcon className="size-4" aria-hidden />
              {t("decisions.reject")}
            </Button>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => handleDecision("need_more_info")}
            >
              <AlertTriangleIcon className="size-4" aria-hidden />
              {t("decisions.needMoreInfo")}
            </Button>
            <Button
              variant="secondary"
              className="rounded-xl"
              onClick={() => handleDecision("assign_recruiter")}
            >
              <UserPlusIcon className="size-4" aria-hidden />
              {t("decisions.assignRecruiter")}
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </ProfileSection>
  );
}

export { AICandidateIntelligenceSection };
