"use client";

import Link from "next/link";
import { AlertTriangleIcon, CheckCircle2Icon } from "lucide-react";
import { useTranslations } from "next-intl";

import { StageBadge } from "@/features/candidates/components/stage-badge";
import type { DuplicateMatch } from "@/features/referrals/services/candidate-lookup.port";
import { ROUTES } from "@/lib/constants/routes";
import { Button } from "@/components/ui/button";

interface CandidatePhoneDuplicateAlertProps {
  match: DuplicateMatch;
  onDismiss: () => void;
  variant?: "inline" | "banner";
}

function CandidatePhoneDuplicateAlert({
  match,
  onDismiss,
  variant = "inline",
}: CandidatePhoneDuplicateAlertProps) {
  const t = useTranslations("referrals.duplicateCreate");

  return (
    <div
      className={
        variant === "banner"
          ? "rounded-xl border border-destructive/30 bg-destructive/10 p-4"
          : "mt-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3"
      }
    >
      <div className="flex items-start gap-3">
        <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className="text-sm font-semibold text-foreground">{t("inlineTitle")}</p>
            <div className="mt-1 flex items-center gap-2 text-sm text-success">
              <CheckCircle2Icon className="size-4 shrink-0" aria-hidden />
              <span>{t("alreadyCreated")}</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{match.candidate.fullName}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {match.candidate.stage ? (
                <StageBadge stage={match.candidate.stage} size="sm" />
              ) : null}
              <span className="text-xs text-muted-foreground">
                {t("recruiter", { name: match.candidate.recruiter })}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" className="rounded-lg" render={<Link href={ROUTES.CANDIDATE(match.candidateId)} />}>
              {t("openExisting")}
            </Button>
            <Button size="sm" variant="outline" className="rounded-lg" onClick={onDismiss}>
              {t("continueAnyway")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export { CandidatePhoneDuplicateAlert };
