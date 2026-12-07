"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";

import { ProfileSection } from "@/features/candidates/components/profile/profile-section";
import { DynamicFieldRenderer } from "@/features/candidate-fields/components/dynamic-field-renderer";
import { useVisibleCandidateFields } from "@/features/candidate-fields/hooks/use-candidate-fields";
import type {
  CandidateFieldDefinition,
  CandidateFieldFormValues,
  CandidateFieldSection,
  CandidateFieldValue,
} from "@/features/candidate-fields/types/candidate-fields.types";
import { CandidatePhoneDuplicateAlert } from "@/features/referrals/components/candidate-phone-duplicate-alert";
import { duplicateDetectionService } from "@/lib/duplicate-detection";
import { cn } from "@/lib/utils";

interface DynamicCandidateProfileSectionsProps {
  values: CandidateFieldFormValues;
  isEditing: boolean;
  errors?: Record<string, string>;
  onChange: (key: string, value: CandidateFieldValue) => void;
  excludeFieldKeys?: string[];
  excludeSections?: CandidateFieldSection[];
  excludeCandidateId?: string;
  enablePhoneDuplicateCheck?: boolean;
  onDuplicateDismiss?: () => void;
}

function DynamicCandidateProfileSections({
  values,
  isEditing,
  errors = {},
  onChange,
  excludeFieldKeys = [],
  excludeSections = [],
  excludeCandidateId,
  enablePhoneDuplicateCheck = false,
  onDuplicateDismiss,
}: DynamicCandidateProfileSectionsProps) {
  const tSections = useTranslations("candidateFields.sections");
  const tStages = useTranslations("stages");
  const tFilters = useTranslations("filters");
  const tFields = useTranslations("candidateForm.fields");
  const tAnalyticsSeniority = useTranslations("analytics.seniority");
  const tAnalyticsSources = useTranslations("analytics.sources");
  const tAnalyticsRejectionReasons = useTranslations("analytics.rejectionReasons");
  const tAnalyticsDepartments = useTranslations("analytics.departments");
  const configuredFields = useVisibleCandidateFields();
  const visibleFields = useMemo(
    () =>
      configuredFields.filter(
        (field) =>
          !field.visibleWhen || Object.is(values[field.visibleWhen.key], field.visibleWhen.equals)
      ),
    [configuredFields, values]
  );

  const optionLabels = useMemo<Record<string, (value: string) => string>>(
    () => ({
      seniority: (value) => tAnalyticsSeniority(value as never),
      sourceId: (value) => {
        const key =
          value === "work_ua"
            ? "workUa"
            : value === "linkedin"
              ? "linkedin"
              : value === "djinni"
                ? "djinni"
                : value === "referral"
                  ? "referral"
                  : value === "telegram"
                    ? "telegram"
                    : value === "website"
                      ? "website"
                      : "other";
        return tAnalyticsSources(key as never);
      },
      rejectionReasonId: (value) => {
        const key =
          value === "not_suitable"
            ? "notSuitable"
            : value === "declined"
              ? "declined"
              : value === "no_response"
                ? "noResponse"
                : value === "security_failed"
                  ? "securityFailed"
                  : value === "counter_offer"
                    ? "counterOffer"
                    : value === "compensation"
                      ? "compensation"
                      : value === "experience_mismatch"
                        ? "experienceMismatch"
                        : value === "no_interest"
                          ? "noInterest"
                          : value === "position_closed"
                            ? "positionClosed"
                            : "other";
        return tAnalyticsRejectionReasons(key as never);
      },
      departmentId: (value) => tAnalyticsDepartments(value as never),
    }),
    [tAnalyticsDepartments, tAnalyticsRejectionReasons, tAnalyticsSeniority, tAnalyticsSources]
  );

  const resolvePlaceholder = (field: CandidateFieldDefinition) => {
    const key = `${field.key}.placeholder`;
    if (tFields.has(key as never)) {
      return tFields(key as never);
    }
    return field.type === "select" || field.type === "multi_select"
      ? tFields("selectPlaceholder" as never)
      : undefined;
  };

  const phoneDuplicateMatch = useMemo(() => {
    if (!isEditing || !enablePhoneDuplicateCheck) {
      return null;
    }
    const phone = String(values.phone ?? "").trim();
    if (phone.length < 6) {
      return null;
    }
    return duplicateDetectionService.findDuplicate({ phone }, { excludeCandidateId });
  }, [
    enablePhoneDuplicateCheck,
    excludeCandidateId,
    isEditing,
    values.phone,
  ]);

  const sectionEntries = useMemo(() => {
    const grouped = new Map<CandidateFieldSection, typeof visibleFields>();

    for (const field of visibleFields) {
      if (excludeFieldKeys.includes(field.key) || excludeSections.includes(field.section)) {
        continue;
      }
      const current = grouped.get(field.section) ?? [];
      current.push(field);
      grouped.set(field.section, current);
    }

    return Array.from(grouped.entries());
  }, [excludeFieldKeys, excludeSections, visibleFields]);

  if (sectionEntries.length === 0) {
    return null;
  }

  return (
    <>
      {sectionEntries.map(([section, fields]) => (
        <ProfileSection key={section} title={tSections(section)}>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <div
                key={field.id}
                className={cn(
                  field.type === "textarea" || field.type === "multi_select"
                    ? "sm:col-span-2"
                    : undefined
                )}
              >
                <DynamicFieldRenderer
                  field={field}
                  value={values[field.key]}
                  error={errors[field.key]}
                  readOnly={!isEditing}
                  onChange={(value) => onChange(field.key, value)}
                  labelText={tFields(`${field.key}.label` as never)}
                  descriptionText={
                    !field.description ? undefined : tFields(`${field.key}.description` as never)
                  }
                  placeholderText={resolvePlaceholder(field)}
                  stageLabel={(value) => tStages(value as never)}
                  riskLabel={(value) => tFilters(`risk.${value}` as never)}
                  optionLabels={optionLabels}
                />
                {field.key === "phone" && phoneDuplicateMatch ? (
                  <CandidatePhoneDuplicateAlert
                    match={phoneDuplicateMatch}
                    onDismiss={() => onDuplicateDismiss?.()}
                  />
                ) : null}
              </div>
            ))}
          </div>
        </ProfileSection>
      ))}
    </>
  );
}

export { DynamicCandidateProfileSections };
