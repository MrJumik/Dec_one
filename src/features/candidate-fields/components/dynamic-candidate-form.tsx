"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { DynamicFieldRenderer } from "@/features/candidate-fields/components/dynamic-field-renderer";
import { useVisibleCandidateFields } from "@/features/candidate-fields/hooks/use-candidate-fields";
import type {
  CandidateFieldDefinition,
  CandidateFieldFormValues,
  CandidateFieldSection,
  CandidateFieldValue,
} from "@/features/candidate-fields/types/candidate-fields.types";
import { applyCandidateNameFieldChange } from "@/features/candidate-fields/utils/candidate-name-field-change";
import {
  buildDefaultFormValues,
  localizeValidationError,
  validateCandidateForm,
} from "@/features/candidate-fields/utils/field-validation";
import { CandidatePhoneDuplicateAlert } from "@/features/referrals/components/candidate-phone-duplicate-alert";
import { duplicateDetectionService } from "@/lib/duplicate-detection";
import { cn } from "@/lib/utils";

export interface CandidateFormSubmitOptions {
  allowDuplicate?: boolean;
  /** Stable origin key written to the candidate profile. */
  createdFrom?: string;
}

interface DynamicCandidateFormProps {
  initialValues?: CandidateFieldFormValues;
  onSubmit: (
    values: CandidateFieldFormValues,
    options?: CandidateFormSubmitOptions
  ) => Promise<void> | void;
  onCancel?: () => void;
  submitLabel: string;
  cancelLabel?: string;
  className?: string;
  readOnly?: boolean;
  showActions?: boolean;
  sections?: CandidateFieldSection[];
  highlightedFieldKeys?: string[];
  excludeFieldKeys?: string[];
  enablePhoneDuplicateCheck?: boolean;
  excludeCandidateId?: string;
  fieldOptions?: Record<string, string[]>;
  optionLabels?: Record<string, (value: string) => string>;
  onError?: (error: unknown) => void;
  hideRequiredMark?: boolean;
  /** Explicit create-form field order. When set, section headings are omitted. */
  includeFieldKeys?: string[];
  hideDescriptions?: boolean;
  readOnlyFieldKeys?: string[];
  labelOverrides?: Record<string, string>;
  /** Rendered after all fields but before the form actions. */
  beforeActions?: ReactNode;
}

function DynamicCandidateForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel,
  cancelLabel = "Cancel",
  className,
  readOnly = false,
  showActions = true,
  sections,
  highlightedFieldKeys = [],
  excludeFieldKeys = [],
  enablePhoneDuplicateCheck = false,
  excludeCandidateId,
  fieldOptions,
  optionLabels,
  onError,
  hideRequiredMark = false,
  includeFieldKeys,
  hideDescriptions = false,
  readOnlyFieldKeys = [],
  labelOverrides,
  beforeActions,
}: DynamicCandidateFormProps) {
  const tSections = useTranslations("candidateFields.sections");
  const tStages = useTranslations("stages");
  const tFilters = useTranslations("filters");
  const tFields = useTranslations("candidateForm.fields");
  const tErrors = useTranslations("candidateForm.errors");
  const configuredFields = useVisibleCandidateFields({
    sections,
    excludeFieldKeys,
    includeHidden: Boolean(includeFieldKeys),
  });
  const orderedFields = useMemo(() => {
    if (!includeFieldKeys) return configuredFields;

    const byKey = new Map(configuredFields.map((field) => [field.key, field]));
    return includeFieldKeys
      .map((key) => byKey.get(key))
      .filter((field): field is CandidateFieldDefinition => Boolean(field));
  }, [configuredFields, includeFieldKeys]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const defaults = useMemo(
    () => ({
      ...buildDefaultFormValues(orderedFields),
      ...initialValues,
    }),
    [initialValues, orderedFields]
  );

  const [values, setValues] = useState<CandidateFieldFormValues>(defaults);
  const visibleFields = useMemo(
    () =>
      orderedFields.filter(
        (field) =>
          !field.visibleWhen || Object.is(values[field.visibleWhen.key], field.visibleWhen.equals)
      ),
    [orderedFields, values]
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [duplicateAcknowledged, setDuplicateAcknowledged] = useState(false);
  const defaultsKey = useMemo(() => JSON.stringify(defaults), [defaults]);
  const lastDefaultsKey = useRef(defaultsKey);

  // Only reset edited values when the incoming initial values actually change.
  // A new options/array identity alone must not erase the candidate form.
  useEffect(() => {
    if (lastDefaultsKey.current === defaultsKey) return;
    lastDefaultsKey.current = defaultsKey;
    setValues(defaults);
    setDuplicateAcknowledged(false);
  }, [defaults, defaultsKey]);

  const phoneDuplicateMatch = useMemo(() => {
    if (!enablePhoneDuplicateCheck) {
      return null;
    }
    const phone = String(values.phone ?? "").trim();
    if (phone.length < 6) {
      return null;
    }
    return duplicateDetectionService.findDuplicate({ phone }, { excludeCandidateId });
  }, [enablePhoneDuplicateCheck, excludeCandidateId, values.phone]);

  const saveBlockedByDuplicate = Boolean(phoneDuplicateMatch) && !duplicateAcknowledged;

  const sectionEntries = useMemo(() => {
    const grouped = new Map<CandidateFieldSection, typeof visibleFields>();
    for (const field of visibleFields) {
      grouped.set(field.section, [...(grouped.get(field.section) ?? []), field]);
    }
    return Array.from(grouped.entries());
  }, [visibleFields]);

  const handleChange = (key: string, value: CandidateFieldValue) => {
    if (key === "phone") {
      setDuplicateAcknowledged(false);
    }
    setValues((current) => {
      const next = {
        ...current,
        ...applyCandidateNameFieldChange(current, key, value, { normalizeNameParts: true }),
      };
      if (key === "isRecommended" && value !== true) {
        next.recommenderFullName = "";
      }
      return next;
    });
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const renderField = (baseField: CandidateFieldDefinition) => {
    const field =
      fieldOptions?.[baseField.key] !== undefined
        ? { ...baseField, options: fieldOptions[baseField.key] }
        : baseField;
    const translatedLabel =
      labelOverrides?.[field.key] ?? tFields(`${field.key}.label` as never);
    const translatedDescription =
      !hideDescriptions && field.description
        ? tFields(`${field.key}.description` as never)
        : undefined;
    const placeholderKey = `${field.key}.placeholder`;
    const translatedPlaceholder = tFields.has(placeholderKey as never)
      ? tFields(placeholderKey as never)
      : field.type === "select" || field.type === "multi_select"
        ? tFields("selectPlaceholder" as never)
        : undefined;

    return (
      <div
        key={field.id}
        className={cn(
          field.type === "textarea" || field.type === "multi_select" || field.type === "tags"
            ? "sm:col-span-2"
            : undefined,
          highlightedFieldKeys.includes(field.key) &&
            "rounded-xl ring-2 ring-warning/40 ring-offset-2 ring-offset-background"
        )}
      >
        <DynamicFieldRenderer
          field={field}
          value={values[field.key]}
          error={errors[field.key]}
          readOnly={readOnly || readOnlyFieldKeys.includes(field.key)}
          onChange={(value) => handleChange(field.key, value)}
          stageLabel={(value) => tStages(value as never)}
          riskLabel={(value) => tFilters(`risk.${value}` as never)}
          labelText={translatedLabel}
          descriptionText={translatedDescription}
          placeholderText={translatedPlaceholder}
          optionLabels={optionLabels}
          hideRequiredMark={hideRequiredMark}
          hideDescription={hideDescriptions}
        />
        {field.key === "phone" && phoneDuplicateMatch ? (
          <CandidatePhoneDuplicateAlert
            match={phoneDuplicateMatch}
            onDismiss={() => setDuplicateAcknowledged(true)}
          />
        ) : null}
      </div>
    );
  };

  const handleSubmit = async () => {
    if (saveBlockedByDuplicate) {
      return;
    }

    const rawErrors = validateCandidateForm(visibleFields, values);
    const nextErrors = Object.fromEntries(
      Object.entries(rawErrors).map(([key, message]) => [key, localizeValidationError(message, tErrors)])
    );
    if (
      values.isRecommended === true &&
      !String(values.recommenderFullName ?? "").trim()
    ) {
      nextErrors.recommenderFullName = tErrors("required");
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(values, { allowDuplicate: duplicateAcknowledged });
    } catch (error) {
      onError?.(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={cn("space-y-6", className)}>
      {includeFieldKeys ? (
        <div className="grid gap-4 sm:grid-cols-2">{visibleFields.map(renderField)}</div>
      ) : (
        sectionEntries.map(([section, fields]) => (
          <section key={section} className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">{tSections(section)}</h3>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">{fields.map(renderField)}</div>
          </section>
        ))
      )}

      {beforeActions}

      {showActions && !readOnly ? (
        <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
          {onCancel ? (
            <Button variant="outline" className="rounded-xl" onClick={onCancel} disabled={isSubmitting}>
              {cancelLabel}
            </Button>
          ) : null}
          <Button
            className="rounded-xl"
            onClick={() => void handleSubmit()}
            disabled={isSubmitting || saveBlockedByDuplicate}
          >
            {isSubmitting ? <Spinner size="sm" className="text-primary-foreground" /> : null}
            {submitLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export { DynamicCandidateForm };
