"use client";

import Link from "next/link";
import { CopyIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { StageBadge } from "@/features/candidates/components/stage-badge";
import { useAccessibleBaseIds } from "@/features/candidates/hooks/use-candidate-bases";
import { useCandidatesList } from "@/features/candidates/hooks/use-candidates";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { canAccessBase } from "@/features/candidates/utils/candidate-access";
import { findLinkedDuplicateCandidateId } from "@/lib/duplicate-detection/duplicate-index";
import { ROUTES } from "@/lib/constants/routes";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface DuplicateIndicatorProps {
  candidate: Candidate;
  className?: string;
  size?: "sm" | "md";
}

function DuplicateIndicator({ candidate, className, size = "sm" }: DuplicateIndicatorProps) {
  const t = useTranslations("duplicates.indicator");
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

  const iconSize = size === "sm" ? "size-3.5" : "size-4";

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            className={cn(
              "inline-flex cursor-default items-center justify-center rounded-md border border-destructive/30 bg-destructive/10 text-destructive",
              size === "sm" ? "size-5" : "size-6",
              className
            )}
            aria-label={t("ariaLabel")}
          />
        }
      >
        <CopyIcon className={iconSize} aria-hidden />
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs space-y-2 p-3">
        <p className="text-xs font-semibold text-foreground">{t("title")}</p>
        {linked ? (
          <>
            <p className="text-xs text-muted-foreground">{linked.fullName}</p>
            {canViewDetails ? <StageBadge stage={linked.stage} size="sm" /> : null}
            <Link
              href={ROUTES.CANDIDATE(linked.id)}
              className="inline-flex text-xs font-medium text-primary hover:underline"
            >
              {t("openLinked")}
            </Link>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{t("unknown")}</p>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

export { DuplicateIndicator };
