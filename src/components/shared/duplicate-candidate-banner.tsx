"use client";

import Link from "next/link";
import { AlertTriangleIcon, ExternalLinkIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { StageBadge } from "@/features/candidates/components/stage-badge";
import { useAccessibleBaseIds } from "@/features/candidates/hooks/use-candidate-bases";
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { canAccessBase } from "@/features/candidates/utils/candidate-access";
import { findLinkedDuplicateCandidateId } from "@/lib/duplicate-detection/duplicate-index";
import { ROUTES } from "@/lib/constants/routes";
import { Button } from "@/components/ui/button";

interface DuplicateCandidateBannerProps {
  candidate: Candidate;
}

function DuplicateCandidateBanner({ candidate }: DuplicateCandidateBannerProps) {
  const t = useTranslations("duplicates.banner");
  const { candidates } = useCandidatesList();
  const accessibleBaseIds = useAccessibleBaseIds();

  const linkedId =
    candidate.duplicateOfCandidateId ??
    findLinkedDuplicateCandidateId(candidates, candidate.id);

  if (!linkedId) {
    return null;
  }

  const linked = candidates.find((entry) => entry.id === linkedId);
  const canViewDetails = linked ? canAccessBase(linked.base, accessibleBaseIds) : false;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3">
      <div className="flex items-start gap-3">
        <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">{t("title")}</p>
          {linked ? (
            <>
              <p className="text-sm text-muted-foreground">{linked.fullName}</p>
              {canViewDetails ? (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <StageBadge stage={linked.stage} size="sm" />
                  <span className="text-xs text-muted-foreground">
                    {t("recruiter", { name: linked.recruiter })}
                  </span>
                </div>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{t("unknown")}</p>
          )}
        </div>
      </div>
      {linked ? (
        <Button
          size="sm"
          variant="outline"
          className="rounded-xl gap-1.5 border-destructive/30"
          render={<Link href={ROUTES.CANDIDATE(linked.id)} />}
        >
          <ExternalLinkIcon className="size-3.5" aria-hidden />
          {t("openLinked")}
        </Button>
      ) : null}
    </div>
  );
}

export { DuplicateCandidateBanner };
