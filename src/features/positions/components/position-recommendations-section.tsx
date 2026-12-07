"use client";

import Link from "next/link";
import { ExternalLinkIcon, SparklesIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { CandidateAvatar } from "@/components/shared/candidate-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StageBadge } from "@/features/candidates/components/stage-badge";
import { PositionSection } from "@/features/positions/components/position-section";
import type { CandidateRecommendation } from "@/features/positions/utils/position-recommendations";
import { ROUTES } from "@/lib/constants/routes";

interface PositionRecommendationsSectionProps {
  recommendations: CandidateRecommendation[];
  className?: string;
}

function PositionRecommendationsSection({
  recommendations,
  className,
}: PositionRecommendationsSectionProps) {
  const t = useTranslations("positions");
  const tActions = useTranslations("common.actions");

  return (
    <PositionSection
      title={t("sections.recommendations")}
      description={t("recommendations.description")}
      className={className}
    >
      {recommendations.length === 0 ? (
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("recommendations.empty")}
        </p>
      ) : (
        <div className="space-y-2">
          {recommendations.map(({ candidate, matchedKeywords, score }) => (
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
                <p className="truncate text-sm font-medium text-foreground">
                  {candidate.fullName}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <StageBadge stage={candidate.stage} size="sm" />
                  <Badge variant="default" size="sm" className="gap-1" aria-label={String(score)}>
                    <SparklesIcon className="size-3" aria-hidden />
                    {score}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {t("recommendations.matched", { tags: matchedKeywords.join(", ") })}
                  </span>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg"
                render={<Link href={ROUTES.CANDIDATE(candidate.id)} />}
              >
                <ExternalLinkIcon className="size-3.5" aria-hidden />
                {tActions("view")}
              </Button>
            </div>
          ))}
        </div>
      )}
    </PositionSection>
  );
}

export { PositionRecommendationsSection };
