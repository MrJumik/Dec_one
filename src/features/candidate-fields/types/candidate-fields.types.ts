import type { Role } from "@/features/auth/types/auth.types";
import type { CandidateRisk } from "@/features/candidates/types/candidate.types";

export type CandidateFieldType =
  | "text"
  | "textarea"
  | "number"
  | "email"
  | "phone"
  | "url"
  | "date"
  | "checkbox"
  | "select"
  | "multi_select"
  | "tags";

export type CandidateFieldSection =
  | "personal"
  | "contact"
  | "experience"
  | "skills"
  | "security"
  | "documents"
  | "military"
  | "salary"
  | "custom";

export type CandidateFieldValue = string | number | boolean | string[] | null | undefined;

export interface CandidateFieldDefinition {
  id: string;
  name: string;
  key: string;
  type: CandidateFieldType;
  placeholder?: string;
  description?: string;
  required: boolean;
  visible: boolean;
  enabled: boolean;
  searchable: boolean;
  filterable: boolean;
  defaultValue?: CandidateFieldValue;
  section: CandidateFieldSection;
  roleVisibility: Role[];
  options?: string[];
  order: number;
  isSystem?: boolean;
  /** Conditional visibility driven by another field's current form value. */
  visibleWhen?: { key: string; equals: CandidateFieldValue };
}

export type CandidateFieldRuleOperator =
  | "equals"
  | "not_equals"
  | "is_true"
  | "is_false"
  | "contains";

export type CandidateFieldRuleOutcomeType = "set_risk" | "add_risk_reason" | "add_warning";

export interface CandidateFieldRule {
  id: string;
  name: string;
  enabled: boolean;
  fieldKey: string;
  operator: CandidateFieldRuleOperator;
  value?: CandidateFieldValue;
  outcome: {
    type: CandidateFieldRuleOutcomeType;
    risk?: CandidateRisk;
    message: string;
  };
  order: number;
}

export interface CandidateRuleExecutionResult {
  risk?: CandidateRisk;
  riskReasons: string[];
  warnings: string[];
}

export interface CandidateFieldFormValues {
  [key: string]: CandidateFieldValue;
}

export interface CreateCandidateFieldInput {
  name: string;
  key: string;
  type: CandidateFieldType;
  placeholder?: string;
  description?: string;
  required?: boolean;
  visible?: boolean;
  enabled?: boolean;
  searchable?: boolean;
  filterable?: boolean;
  defaultValue?: CandidateFieldValue;
  section: CandidateFieldSection;
  roleVisibility?: Role[];
  options?: string[];
}

export interface UpdateCandidateFieldInput extends Partial<CreateCandidateFieldInput> {
  order?: number;
}

export interface CreateCandidateFieldRuleInput {
  name: string;
  fieldKey: string;
  operator: CandidateFieldRuleOperator;
  value?: CandidateFieldValue;
  outcome: CandidateFieldRule["outcome"];
}

export interface UpdateCandidateFieldRuleInput extends Partial<CreateCandidateFieldRuleInput> {
  enabled?: boolean;
  order?: number;
}

export const CANDIDATE_FIELD_SECTIONS: CandidateFieldSection[] = [
  "personal",
  "contact",
  "experience",
  "skills",
  "security",
  "documents",
  "military",
  "salary",
  "custom",
];

export const CANDIDATE_FIELD_TYPES: CandidateFieldType[] = [
  "text",
  "textarea",
  "number",
  "email",
  "phone",
  "url",
  "date",
  "checkbox",
  "select",
  "multi_select",
  "tags",
];

export const SYSTEM_CANDIDATE_FIELD_KEYS = [
  "base",
  "firstName",
  "lastName",
  "patronymic",
  "fullName",
  "fullNameEn",
  "fullNameEnSource",
  "age",
  "phone",
  "email",
  "city",
  "district",
  "position",
  "recruiter",
  "stage",
  "risk",
  "availableFrom",
  "experience",
  "keywords",
  "notes",
  "isRecommended",
  "recommenderFullName",
  "relativesInRF",
  "workedInTOT",
  "reserveMissing",
  "taxNumber",
  "militaryCategory",
  "seniority",
  "source",
  "sourceId",
  "sourceLabel",
  "rejectionReasonId",
  "vacancyId",
  "departmentId",
  "firstContactAt",
  "offerAcceptedAt",
] as const;

export type SystemCandidateFieldKey = (typeof SYSTEM_CANDIDATE_FIELD_KEYS)[number];
