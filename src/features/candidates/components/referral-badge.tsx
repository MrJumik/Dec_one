"use client";

import { useTranslations } from "next-intl";

import type { Candidate } from "@/features/candidates/types/candidate.types";
import { getReferralBadgeLabel } from "@/features/candidates/utils/referral-utils";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ReferralBadgeProps {
  candidate: Candidate;
  className?: string;
}

function ReferralBadge({ candidate, className }: ReferralBadgeProps) {
  const t = useTranslations("candidates.referral.badge");
  const label = getReferralBadgeLabel(candidate);

  if (!label) {
    return null;
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-md border-info/30 bg-info/10 px-1.5 py-0 text-[10px] font-semibold tracking-wide text-info",
        className
      )}
    >
      {t("label", { name: label })}
    </Badge>
  );
}

export { ReferralBadge };
