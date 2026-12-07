"use client";

import { useTranslations } from "next-intl";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useAccessibleBases } from "@/features/candidates/hooks/use-candidate-bases";
import type { CandidateBaseId } from "@/features/candidates/constants/candidate-bases";
import { usePositionsMetaStore } from "@/features/positions/stores/positions-meta.store";
import { cn } from "@/lib/utils";

interface PositionAccessFieldsProps {
  baseIds?: CandidateBaseId[];
  allowedRecruiterIds?: string[];
  onChange: (next: {
    baseIds: CandidateBaseId[];
    allowedRecruiterIds: string[];
  }) => void;
  className?: string;
}

function PositionAccessFields({
  baseIds,
  allowedRecruiterIds,
  onChange,
  className,
}: PositionAccessFieldsProps) {
  const t = useTranslations("positions.baseAccess");
  const tBases = useTranslations("candidateBases");
  const accessibleBases = useAccessibleBases();
  const recruiters = usePositionsMetaStore((state) => state.recruiters);

  const accessibleBaseIds = accessibleBases.map((base) => base.id);
  const selectedBaseIds = baseIds ?? accessibleBaseIds;
  const recruiterNames = recruiters.map((recruiter) => recruiter.fullName);
  const selectedRecruiters = allowedRecruiterIds ?? recruiterNames;

  const updateBases = (baseId: CandidateBaseId, checked: boolean) => {
    const next = checked
      ? [...new Set([...selectedBaseIds, baseId])]
      : selectedBaseIds.filter((id) => id !== baseId);
    if (next.length === 0) return;
    onChange({
      baseIds: accessibleBaseIds.filter((id) => next.includes(id)),
      allowedRecruiterIds: selectedRecruiters,
    });
  };

  const updateRecruiters = (name: string, checked: boolean) => {
    const next = checked
      ? [...new Set([...selectedRecruiters, name])]
      : selectedRecruiters.filter((entry) => entry !== name);
    if (next.length === 0) return;
    onChange({
      baseIds: selectedBaseIds,
      allowedRecruiterIds: recruiterNames.filter((entry) => next.includes(entry)),
    });
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="space-y-2">
        <Label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {t("bases")}
        </Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {accessibleBases.map((base) => {
            const checked = selectedBaseIds.includes(base.id);
            return (
              <label
                key={base.id}
                className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/40 px-3 py-2.5 text-sm text-foreground"
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={() => updateBases(base.id, !checked)}
                />
                {tBases(`names.${base.id}` as never)}
              </label>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {t("recruiters")}
        </Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {recruiters.map((recruiter) => {
            const checked = selectedRecruiters.includes(recruiter.fullName);
            return (
              <label
                key={recruiter.id}
                className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/40 px-3 py-2.5 text-sm text-foreground"
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={() => updateRecruiters(recruiter.fullName, !checked)}
                />
                {recruiter.fullName}
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export { PositionAccessFields };
