"use client";

import Link from "next/link";
import { CheckCircle2Icon } from "lucide-react";
import { useTranslations } from "next-intl";

import { StageBadge } from "@/features/candidates/components/stage-badge";
import type { DuplicateMatch } from "@/features/referrals/services/candidate-lookup.port";
import { ROUTES } from "@/lib/constants/routes";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface DuplicateCandidateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  match: DuplicateMatch | null;
  /** Full pipeline details are rendered only for candidates in an accessible base. */
  canViewDetails: boolean;
  onCreateAnyway: () => void;
}

function DuplicateCandidateDialog({
  open,
  onOpenChange,
  match,
  canViewDetails,
  onCreateAnyway,
}: DuplicateCandidateDialogProps) {
  const t = useTranslations("referrals.duplicateSave");
  const tSummary = useTranslations("candidates.profile.sections.candidateSummary");

  if (!match) {
    return null;
  }

  const showDetails = canViewDetails && !match.candidate.restricted;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
        </AlertDialogHeader>
        <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">
          <CheckCircle2Icon className="size-4 shrink-0" aria-hidden />
          <span>{t("alreadyCreated")}</span>
        </div>
        <div className="space-y-3 text-sm text-muted-foreground">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("candidateLabel")}
            </p>
            <p className="mt-1 font-medium text-foreground">{match.candidate.fullName}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("recruiterLabel")}
            </p>
            <p className="mt-1 font-medium text-foreground">{match.candidate.recruiter}</p>
          </div>
          {showDetails && match.candidate.stage ? (
            <div>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t("stageLabel")}
              </p>
              <StageBadge stage={match.candidate.stage} size="sm" />
            </div>
          ) : null}
          {showDetails && match.candidate.position ? (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tSummary("position")}
              </p>
              <p className="mt-1 font-medium text-foreground">{match.candidate.position}</p>
            </div>
          ) : null}
          {!showDetails && t.has("restrictedNotice") ? (
            <p className="text-xs text-muted-foreground">{t("restrictedNotice")}</p>
          ) : null}
        </div>
        <AlertDialogFooter className="flex-col gap-2 sm:flex-row">
          <AlertDialogCancel className="rounded-xl">{t("cancel")}</AlertDialogCancel>
          <Button
            variant="outline"
            className="rounded-xl"
            render={<Link href={ROUTES.CANDIDATE(match.candidateId)} />}
          >
            {t("openExisting")}
          </Button>
          <Button variant="destructive" className="rounded-xl" onClick={onCreateAnyway}>
            {t("createAnyway")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export { DuplicateCandidateDialog };
