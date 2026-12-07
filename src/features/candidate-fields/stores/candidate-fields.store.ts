import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  DEFAULT_CANDIDATE_FIELD_DEFINITIONS,
  DEFAULT_CANDIDATE_FIELD_RULES,
} from "@/features/candidate-fields/constants/default-candidate-fields";
import type {
  CandidateFieldDefinition,
  CandidateFieldRule,
  CreateCandidateFieldInput,
  CreateCandidateFieldRuleInput,
  UpdateCandidateFieldInput,
  UpdateCandidateFieldRuleInput,
} from "@/features/candidate-fields/types/candidate-fields.types";
import { SYSTEM_CANDIDATE_FIELD_KEYS } from "@/features/candidate-fields/types/candidate-fields.types";
import { slugifyFieldKey } from "@/features/candidate-fields/utils/field-validation";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";

interface CandidateFieldsStore {
  fields: CandidateFieldDefinition[];
  rules: CandidateFieldRule[];
  getField: (id: string) => CandidateFieldDefinition | undefined;
  getFieldByKey: (key: string) => CandidateFieldDefinition | undefined;
  addField: (input: CreateCandidateFieldInput) => CandidateFieldDefinition;
  updateField: (id: string, input: UpdateCandidateFieldInput) => void;
  deleteField: (id: string) => void;
  reorderFields: (orderedIds: string[]) => void;
  toggleFieldEnabled: (id: string) => void;
  toggleFieldVisible: (id: string) => void;
  addRule: (input: CreateCandidateFieldRuleInput) => CandidateFieldRule;
  updateRule: (id: string, input: UpdateCandidateFieldRuleInput) => void;
  deleteRule: (id: string) => void;
  reorderRules: (orderedIds: string[]) => void;
  toggleRuleEnabled: (id: string) => void;
  resetFields: () => void;
  resetRules: () => void;
}

function normalizeFieldOrders(fields: CandidateFieldDefinition[]): CandidateFieldDefinition[] {
  return fields
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((field, index) => ({ ...field, order: index }));
}

function normalizeRuleOrders(rules: CandidateFieldRule[]): CandidateFieldRule[] {
  return rules
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((rule, index) => ({ ...rule, order: index }));
}

export const useCandidateFieldsStore = create<CandidateFieldsStore>()(
  persist(
    (set, get) => ({
      fields: normalizeFieldOrders(DEFAULT_CANDIDATE_FIELD_DEFINITIONS),
      rules: normalizeRuleOrders(DEFAULT_CANDIDATE_FIELD_RULES),

      getField: (id) => get().fields.find((field) => field.id === id),
      getFieldByKey: (key) => get().fields.find((field) => field.key === key),

      addField: (input) => {
        const key = input.key.trim() || slugifyFieldKey(input.name);
        const existing = get().fields.find((field) => field.key === key);

        if (existing) {
          throw new Error("Field key already exists");
        }

        const created: CandidateFieldDefinition = {
          id: `field-${Date.now()}`,
          name: input.name.trim(),
          key,
          type: input.type,
          placeholder: input.placeholder,
          description: input.description,
          required: input.required ?? false,
          visible: input.visible ?? true,
          enabled: true,
          searchable: input.searchable ?? false,
          filterable: input.filterable ?? false,
          defaultValue: input.defaultValue,
          section: input.section,
          roleVisibility: input.roleVisibility ?? ["admin", "team_lead", "recruiter", "hiring_manager"],
          options: input.options,
          order: get().fields.length,
        };

        set((state) => ({
          fields: normalizeFieldOrders([...state.fields, created]),
        }));

        return created;
      },

      updateField: (id, input) => {
        set((state) => ({
          fields: normalizeFieldOrders(
            state.fields.map((field) => {
              if (field.id !== id) return field;

              const nextKey = input.key?.trim() ?? field.key;
              if (
                nextKey !== field.key &&
                state.fields.some((entry) => entry.key === nextKey && entry.id !== id)
              ) {
                throw new Error("Field key already exists");
              }

              return {
                ...field,
                ...input,
                key: field.isSystem ? field.key : nextKey,
                name: input.name?.trim() ?? field.name,
              };
            })
          ),
        }));
      },

      deleteField: (id) => {
        const field = get().getField(id);
        if (!field || field.isSystem) {
          return;
        }

        set((state) => ({
          fields: normalizeFieldOrders(state.fields.filter((entry) => entry.id !== id)),
        }));
      },

      reorderFields: (orderedIds) => {
        set((state) => {
          const map = new Map(state.fields.map((field) => [field.id, field]));
          const reordered = orderedIds
            .map((id) => map.get(id))
            .filter((field): field is CandidateFieldDefinition => Boolean(field));

          const remaining = state.fields.filter((field) => !orderedIds.includes(field.id));
          return {
            fields: normalizeFieldOrders([...reordered, ...remaining]),
          };
        });
      },

      toggleFieldEnabled: (id) => {
        set((state) => ({
          fields: state.fields.map((field) =>
            field.id === id ? { ...field, enabled: !field.enabled } : field
          ),
        }));
      },

      toggleFieldVisible: (id) => {
        set((state) => ({
          fields: state.fields.map((field) =>
            field.id === id ? { ...field, visible: !field.visible } : field
          ),
        }));
      },

      addRule: (input) => {
        const created: CandidateFieldRule = {
          id: `rule-${Date.now()}`,
          name: input.name.trim(),
          enabled: true,
          fieldKey: input.fieldKey,
          operator: input.operator,
          value: input.value,
          outcome: input.outcome,
          order: get().rules.length,
        };

        set((state) => ({
          rules: normalizeRuleOrders([...state.rules, created]),
        }));

        return created;
      },

      updateRule: (id, input) => {
        set((state) => ({
          rules: normalizeRuleOrders(
            state.rules.map((rule) =>
              rule.id === id
                ? {
                    ...rule,
                    ...input,
                    name: input.name?.trim() ?? rule.name,
                  }
                : rule
            )
          ),
        }));
      },

      deleteRule: (id) => {
        set((state) => ({
          rules: normalizeRuleOrders(state.rules.filter((rule) => rule.id !== id)),
        }));
      },

      reorderRules: (orderedIds) => {
        set((state) => {
          const map = new Map(state.rules.map((rule) => [rule.id, rule]));
          const reordered = orderedIds
            .map((id) => map.get(id))
            .filter((rule): rule is CandidateFieldRule => Boolean(rule));

          const remaining = state.rules.filter((rule) => !orderedIds.includes(rule.id));
          return {
            rules: normalizeRuleOrders([...reordered, ...remaining]),
          };
        });
      },

      toggleRuleEnabled: (id) => {
        set((state) => ({
          rules: state.rules.map((rule) =>
            rule.id === id ? { ...rule, enabled: !rule.enabled } : rule
          ),
        }));
      },

      resetFields: () => {
        set({ fields: normalizeFieldOrders(DEFAULT_CANDIDATE_FIELD_DEFINITIONS) });
      },

      resetRules: () => {
        set({ rules: normalizeRuleOrders(DEFAULT_CANDIDATE_FIELD_RULES) });
      },
    }),
    {
      name: STORAGE_KEYS.CANDIDATE_FIELDS,
      storage: clientPersistStorage,
      skipHydration: true,
      partialize: (state) => ({ fields: state.fields, rules: state.rules }),
      merge: (persisted, current) => {
        const persistedState = (persisted ?? {}) as Partial<CandidateFieldsStore>;
        const fields = persistedState.fields ?? current.fields;
        const existingKeys = new Set(fields.map((field) => field.key));
        const missingSystemFields = DEFAULT_CANDIDATE_FIELD_DEFINITIONS.filter(
          (field) =>
            (SYSTEM_CANDIDATE_FIELD_KEYS as readonly string[]).includes(field.key) &&
            !existingKeys.has(field.key)
        );

        if (missingSystemFields.length === 0) {
          return { ...current, ...persistedState };
        }

        return {
          ...current,
          ...persistedState,
          fields: normalizeFieldOrders([...fields, ...missingSystemFields]),
        };
      },
    }
  )
);
