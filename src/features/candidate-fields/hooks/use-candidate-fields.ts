"use client";

import { useMemo } from "react";

import { useRole } from "@/features/auth/context/role-context";
import type { Role } from "@/features/auth/types/auth.types";
import { useCandidateFieldsStore } from "@/features/candidate-fields/stores/candidate-fields.store";
import type {
  CandidateFieldDefinition,
  CandidateFieldSection,
} from "@/features/candidate-fields/types/candidate-fields.types";

function isVisibleForRole(field: CandidateFieldDefinition, role: Role | null): boolean {
  if (!role) return false;
  return field.roleVisibility.includes(role);
}

export function useVisibleCandidateFields(options?: {
  includeHidden?: boolean;
  sections?: CandidateFieldSection[];
  excludeFieldKeys?: string[];
}) {
  const { role } = useRole();
  const fields = useCandidateFieldsStore((state) => state.fields);

  return useMemo(() => {
    return fields
      .filter((field) => field.enabled)
      .filter((field) => (options?.includeHidden ? true : field.visible))
      .filter((field) => isVisibleForRole(field, role))
      .filter((field) =>
        options?.sections ? options.sections.includes(field.section) : true
      )
      .filter((field) =>
        options?.excludeFieldKeys ? !options.excludeFieldKeys.includes(field.key) : true
      )
      .slice()
      .sort((a, b) => a.order - b.order);
  }, [fields, options?.excludeFieldKeys, options?.includeHidden, options?.sections, role]);
}

export function useCandidateFieldsBySection() {
  const visibleFields = useVisibleCandidateFields();

  return useMemo(() => {
    const grouped = new Map<CandidateFieldSection, CandidateFieldDefinition[]>();

    for (const field of visibleFields) {
      const current = grouped.get(field.section) ?? [];
      current.push(field);
      grouped.set(field.section, current);
    }

    return grouped;
  }, [visibleFields]);
}

export function useCandidateFieldRules() {
  return useCandidateFieldsStore((state) => state.rules);
}

export function useCandidateFieldsAdmin() {
  const fields = useCandidateFieldsStore((state) => state.fields);
  const rules = useCandidateFieldsStore((state) => state.rules);
  const addField = useCandidateFieldsStore((state) => state.addField);
  const updateField = useCandidateFieldsStore((state) => state.updateField);
  const deleteField = useCandidateFieldsStore((state) => state.deleteField);
  const reorderFields = useCandidateFieldsStore((state) => state.reorderFields);
  const toggleFieldEnabled = useCandidateFieldsStore((state) => state.toggleFieldEnabled);
  const toggleFieldVisible = useCandidateFieldsStore((state) => state.toggleFieldVisible);
  const addRule = useCandidateFieldsStore((state) => state.addRule);
  const updateRule = useCandidateFieldsStore((state) => state.updateRule);
  const deleteRule = useCandidateFieldsStore((state) => state.deleteRule);
  const reorderRules = useCandidateFieldsStore((state) => state.reorderRules);
  const toggleRuleEnabled = useCandidateFieldsStore((state) => state.toggleRuleEnabled);
  const resetFields = useCandidateFieldsStore((state) => state.resetFields);
  const resetRules = useCandidateFieldsStore((state) => state.resetRules);

  return {
    fields,
    rules,
    addField,
    updateField,
    deleteField,
    reorderFields,
    toggleFieldEnabled,
    toggleFieldVisible,
    addRule,
    updateRule,
    deleteRule,
    reorderRules,
    toggleRuleEnabled,
    resetFields,
    resetRules,
  };
}
