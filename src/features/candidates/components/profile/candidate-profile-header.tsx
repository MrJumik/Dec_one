"use client";

import Link from "next/link";
import { ArrowLeftIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";

import { CandidateAvatar } from "@/components/shared/candidate-avatar";
import { StageBadge } from "@/features/candidates/components/stage-badge";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { getCandidateOrigin } from "@/features/candidates/utils/candidate-origin";
import { useIsNewCandidate } from "@/hooks/use-is-new-candidate";
import { ROUTES } from "@/lib/constants/routes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface CandidateProfileHeaderProps {
  candidate: Candidate;
  isEditing: boolean;
  onToggleEdit: () => void;
  canDelete?: boolean;
  onDelete?: () => void;
  isDeleting?: boolean;
}

function CandidateProfileHeader({
  candidate,
  isEditing,
  onToggleEdit,
  canDelete = false,
  onDelete,
  isDeleting = false,
}: CandidateProfileHeaderProps) {
  const t = useTranslations("candidates.profile");
  const tActions = useTranslations("common.actions");
  const tLabels = useTranslations("common.labels");
  const isNew = useIsNewCandidate(candidate.id, candidate.poolStatus);
  const origin = getCandidateOrigin(candidate);
  const originKey = `origins.${origin.key}` as never;
  const originLabel =
    origin.label ?? (t.has(originKey) ? t(originKey) : t("origins.unknown"));

  return (
    <div className="space-y-5">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 rounded-xl text-muted-foreground hover:text-foreground"
        render={<Link href={ROUTES.CANDIDATES} />}
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        {t("backToCandidates")}
      </Button>

      <div className="flex flex-col gap-5 rounded-2xl border border-border/80 bg-card/60 p-5 backdrop-blur-sm md:flex-row md:items-start md:justify-between md:p-6">
        <div className="flex items-start gap-4">
          <CandidateAvatar
            initials={candidate.initials}
            avatarDataUrl={candidate.avatarDataUrl}
            avatarUrl={candidate.avatarUrl}
            avatarColor={candidate.avatarColor}
            className="size-16 rounded-2xl"
            fallbackClassName="rounded-2xl text-lg font-semibold text-white"
            alt={candidate.fullName}
          />
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {candidate.fullName}
              </h1>
              {isNew && (
                <Badge className="rounded-md border-primary/30 bg-primary/15 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-primary uppercase">
                  {tLabels("new")}
                </Badge>
              )}
            </div>
            <p className="text-sm font-normal text-muted-foreground">{candidate.position}</p>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-muted-foreground">{t("addedFrom")}</span>
              <Badge variant="secondary" className="rounded-md px-2 py-0.5 text-[11px]">
                {originLabel}
              </Badge>
            </div>
            <div className="space-y-2">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">{t("currentStage")}</p>
                <StageBadge stage={candidate.stage} size="sm" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {canDelete && !isEditing ? (
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl text-destructive hover:text-destructive"
              onClick={onDelete}
              disabled={isDeleting}
            >
              <Trash2Icon className="size-4" aria-hidden />
              {t("delete.button")}
            </Button>
          ) : null}
          <Button
            variant={isEditing ? "secondary" : "outline"}
            size="sm"
            className="rounded-xl"
            onClick={onToggleEdit}
          >
            <PencilIcon className="size-4" aria-hidden />
            {isEditing ? t("editing") : tActions("edit")}
          </Button>
        </div>
      </div>
    </div>
  );
}

export { CandidateProfileHeader };
