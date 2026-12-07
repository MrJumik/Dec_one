import type {
  CandidateFieldDefinition,
  CandidateFieldFormValues,
  CandidateFieldValue,
} from "@/features/candidate-fields/types/candidate-fields.types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s()-]{7,20}$/;
const URL_PATTERN = /^https?:\/\/.+/i;

export type CandidateFormErrorKey =
  | "required"
  | "email"
  | "phone"
  | "number"
  | "url"
  | "invalid";

export function localizeValidationError(
  message: string,
  t: (key: CandidateFormErrorKey) => string
): string {
  if (/required/i.test(message)) return t("required");
  if (/email/i.test(message)) return t("email");
  if (/phone/i.test(message)) return t("phone");
  if (/number/i.test(message)) return t("number");
  if (/url/i.test(message)) return t("url");
  return t("invalid");
}

export function validateFieldValue(
  field: CandidateFieldDefinition,
  value: CandidateFieldValue
): string | null {
  const isEmpty =
    value === undefined ||
    value === null ||
    value === "" ||
    (Array.isArray(value) && value.length === 0);

  if (field.required && isEmpty) {
    return `${field.name} is required`;
  }

  if (isEmpty) {
    return null;
  }

  switch (field.type) {
    case "email":
      return typeof value === "string" && EMAIL_PATTERN.test(value)
        ? null
        : "Enter a valid email address";
    case "phone":
      return typeof value === "string" && PHONE_PATTERN.test(value)
        ? null
        : "Enter a valid phone number";
    case "url":
      return typeof value === "string" && URL_PATTERN.test(value)
        ? null
        : "Enter a valid URL starting with http:// or https://";
    case "number":
      return typeof value === "number" && !Number.isNaN(value)
        ? null
        : "Enter a valid number";
    case "date":
      return typeof value === "string" && !Number.isNaN(Date.parse(value))
        ? null
        : "Enter a valid date";
    case "checkbox":
      return typeof value === "boolean" ? null : "Invalid checkbox value";
    case "multi_select":
      return Array.isArray(value) ? null : "Select at least one option";
    case "tags":
      return Array.isArray(value) && value.every((entry) => typeof entry === "string")
        ? null
        : "Enter valid keywords";
    default:
      return typeof value === "string" || typeof value === "number" ? null : "Invalid value";
  }
}

export function validateCandidateForm(
  fields: CandidateFieldDefinition[],
  values: CandidateFieldFormValues
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const error = validateFieldValue(field, values[field.key]);
    if (error) {
      errors[field.key] = error;
    }
  }

  return errors;
}

export function buildDefaultFormValues(
  fields: CandidateFieldDefinition[]
): CandidateFieldFormValues {
  return fields.reduce<CandidateFieldFormValues>((acc, field) => {
    acc[field.key] =
      field.defaultValue ??
      (field.type === "checkbox"
        ? false
        : field.type === "multi_select"
          ? []
          : field.type === "number"
            ? 0
            : "");
    return acc;
  }, {});
}

export function slugifyFieldKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}
