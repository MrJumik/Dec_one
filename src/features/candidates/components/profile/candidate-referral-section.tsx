"use client";

import { useTranslations } from "next-intl";

import { CANDIDATE_SOURCE_OPTIONS } from "@/features/candidates/constants/candidate-source.constants";
import type { Candidate, CandidateSource } from "@/features/candidates/types/candidate.types";
import { isReferralSource } from "@/features/candidates/utils/referral-utils";
import { usePositionsMetaStore } from "@/features/positions/stores/positions-meta.store";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface CandidateReferralSectionProps {
  candidate: Candidate;
  isEditing: boolean;
  onChange: (updates: Partial<Candidate>) => void;
  className?: string;
}

function ReadOnlyField({
  label,
  value,
  empty,
}: {
  label: string;
  value?: string;
  empty: string;
}) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-foreground">{value?.trim() || empty}</dd>
    </div>
  );
}

function CandidateReferralSection({
  candidate,
  isEditing,
  onChange,
  className,
}: CandidateReferralSectionProps) {
  const t = useTranslations("candidates.referral");
  const tSources = useTranslations("candidates.referral.sources");
  const tEmpty = useTranslations("common.empty");
  const departments = usePositionsMetaStore((state) => state.departments);

  const source = candidate.source;
  const showReferralFields = isReferralSource(source);

  const handleSourceChange = (nextSource: CandidateSource) => {
    if (nextSource === "referral") {
      onChange({ source: nextSource });
      return;
    }

    onChange({
      source: nextSource,
      referralEmployeeName: undefined,
      referralDepartment: undefined,
      referralNotes: undefined,
    });
  };

  if (!isEditing) {
    return (
      <dl className={cn("grid gap-4 sm:grid-cols-2", className)}>
        <ReadOnlyField
          label={t("fields.source")}
          value={source ? tSources(source) : undefined}
          empty={tEmpty("emDash")}
        />
        {showReferralFields ? (
          <>
            <ReadOnlyField
              label={t("fields.employeeName")}
              value={candidate.referralEmployeeName}
              empty={tEmpty("emDash")}
            />
            <ReadOnlyField
              label={t("fields.department")}
              value={candidate.referralDepartment}
              empty={tEmpty("emDash")}
            />
            <div className="sm:col-span-2">
              <ReadOnlyField
                label={t("fields.notes")}
                value={candidate.referralNotes}
                empty={tEmpty("emDash")}
              />
            </div>
          </>
        ) : null}
      </dl>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="space-y-2">
        <Label>{t("fields.source")}</Label>
        <Select
          value={source ?? ""}
          onValueChange={(value) => value && handleSourceChange(value as CandidateSource)}
        >
          <SelectTrigger className="rounded-xl">
            <SelectValue placeholder={t("placeholders.source")} />
          </SelectTrigger>
          <SelectContent>
            {CANDIDATE_SOURCE_OPTIONS.map((option) => (
              <SelectItem key={option} value={option}>
                {tSources(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {showReferralFields ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="referral-employee-name">{t("fields.employeeName")}</Label>
            <Input
              id="referral-employee-name"
              value={candidate.referralEmployeeName ?? ""}
              onChange={(event) =>
                onChange({ referralEmployeeName: event.target.value || undefined })
              }
              placeholder={t("placeholders.employeeName")}
              className="rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <Label>{t("fields.department")}</Label>
            <Select
              value={candidate.referralDepartment ?? ""}
              onValueChange={(value) =>
                onChange({ referralDepartment: value || undefined })
              }
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue placeholder={t("placeholders.department")} />
              </SelectTrigger>
              <SelectContent>
                {departments.map((department) => (
                  <SelectItem key={department.id} value={department.name}>
                    {department.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="referral-notes">{t("fields.notes")}</Label>
            <Textarea
              id="referral-notes"
              value={candidate.referralNotes ?? ""}
              onChange={(event) => onChange({ referralNotes: event.target.value || undefined })}
              placeholder={t("placeholders.notes")}
              className="min-h-20 rounded-xl"
            />
          </div>
        </>
      ) : null}
    </div>
  );
}

export { CandidateReferralSection };
