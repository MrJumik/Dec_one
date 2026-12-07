"use client";

import { format, parseISO } from "date-fns";
import { useTranslations } from "next-intl";

import type { Candidate } from "@/features/candidates/types/candidate.types";
import { useReferralsStore } from "@/features/referrals/stores/referrals.store";
import { cn } from "@/lib/utils";

interface CandidateRecommendationInfoSectionProps {
  candidate: Candidate;
  className?: string;
}

function ReadOnlyField({ label, value }: { label: string; value?: string }) {
  const tEmpty = useTranslations("common.empty");

  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-foreground">{value?.trim() || tEmpty("emDash")}</dd>
    </div>
  );
}

function CandidateRecommendationInfoSection({
  candidate,
  className,
}: CandidateRecommendationInfoSectionProps) {
  const t = useTranslations("referrals.profile");
  const referral = useReferralsStore((state) =>
    candidate.referralId
      ? state.referrals.find((entry) => entry.id === candidate.referralId)
      : state.referrals.find((entry) => entry.linkedCandidateId === candidate.id)
  );

  if (!referral) {
    return (
      <p className="text-sm text-muted-foreground">{t("empty")}</p>
    );
  }

  return (
    <dl className={cn("grid gap-4 sm:grid-cols-2", className)}>
      <ReadOnlyField label={t("recommendedBy")} value={referral.recommendedBy} />
      <ReadOnlyField label={t("department")} value={referral.department} />
      <ReadOnlyField label={t("suggestedPosition")} value={referral.suggestedPosition} />
      <ReadOnlyField
        label={t("referralDate")}
        value={format(parseISO(`${referral.createdAt}T12:00:00`), "MMM d, yyyy")}
      />
      <div className="sm:col-span-2">
        <ReadOnlyField label={t("comment")} value={referral.comment} />
      </div>
    </dl>
  );
}

export { CandidateRecommendationInfoSection };
