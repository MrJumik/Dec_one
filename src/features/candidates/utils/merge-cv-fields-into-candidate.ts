import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { CvExtractionResult } from "@/features/candidates/types/cv-import.types";
import { normalizeKeywords } from "@/features/candidates/utils/candidate-keywords";

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

function appendNotes(existing: string | undefined, extracted: string): string | undefined {
  const description = extracted.trim();
  if (!description) return existing;

  const current = existing?.trim();
  if (!current) return description;
  if (current.includes(description)) return current;

  return `${current}\n\n${description}`;
}

/**
 * Applies CV screening results to an existing candidate without overwriting
 * data a recruiter already entered. Missing contact/name fields are filled,
 * while the description is appended and skills are merged.
 */
export function mergeCvFieldsIntoCandidate(
  candidate: Candidate,
  extraction: CvExtractionResult
): { patch: Partial<Candidate>; changed: boolean } {
  const values = extraction.values;
  const patch: Partial<Candidate> = {};
  const fieldValues: Record<string, string | number | boolean | string[] | null> = {
    ...(candidate.fieldValues ?? {}),
  };

  const description = asString(values.notes);
  const notes = appendNotes(candidate.notes, description);
  if (notes !== candidate.notes) {
    patch.notes = notes;
  }

  const keywords = normalizeKeywords([
    ...(candidate.keywords ?? []),
    ...asStringArray(values.keywords),
    ...asStringArray(values.skills),
  ]);
  if (keywords.join("\u0000") !== (candidate.keywords ?? []).join("\u0000")) {
    patch.keywords = keywords;
  }

  const experience = asString(values.experience);
  if (!asString(candidate.experience) && experience) {
    patch.experience = experience;
    fieldValues.experience = experience;
  }

  const existingSkills = normalizeKeywords(asStringArray(fieldValues.skills));
  const mergedSkills = normalizeKeywords([...existingSkills, ...asStringArray(values.skills)]);
  if (mergedSkills.length > 0) {
    fieldValues.skills = mergedSkills;
  }

  for (const key of ["firstName", "lastName", "patronymic"] as const) {
    if (!asString(fieldValues[key]) && asString(values[key])) {
      fieldValues[key] = asString(values[key]);
    }
  }

  const age = asNumber(values.age);
  if ((!candidate.age || candidate.age <= 0) && age && age > 0) {
    patch.age = age;
  }

  const birthDate = asString(values.birthDate);
  if (!candidate.birthDate && birthDate) {
    patch.birthDate = birthDate;
  }

  const taxNumber = asString(values.taxNumber);
  if (!asString(fieldValues.taxNumber) && taxNumber) {
    fieldValues.taxNumber = taxNumber;
  }

  const militaryCategory = asString(values.militaryCategory);
  if (!asString(fieldValues.militaryCategory) && militaryCategory) {
    fieldValues.militaryCategory = militaryCategory;
  }

  if (!candidate.email && asString(values.email)) {
    patch.email = asString(values.email);
  }
  if (!candidate.phone && asString(values.phone)) {
    patch.phone = asString(values.phone);
  }
  if (!candidate.city && asString(values.city)) {
    patch.city = asString(values.city);
  }
  if (!candidate.fullNameEn && asString(values.fullNameEn)) {
    patch.fullNameEn = asString(values.fullNameEn);
    patch.fullNameEnSource = "auto";
  }

  if (JSON.stringify(fieldValues) !== JSON.stringify(candidate.fieldValues ?? {})) {
    patch.fieldValues = fieldValues;
  }

  return { patch, changed: Object.keys(patch).length > 0 };
}
