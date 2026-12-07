import type {
  CandidateFieldFormValues,
  CandidateFieldValue,
} from "@/features/candidate-fields/types/candidate-fields.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { resolveCandidateNameFields, resolveCandidateNameUpdate } from "@/features/candidates/utils/candidate-name";
import {
  CANDIDATE_NAME_PART_KEYS,
  composeCandidateFullName,
  normalizeCandidateNamePart,
  splitCandidateNameParts,
} from "@/features/candidates/utils/candidate-name-parts";
import { detectNameScript } from "@/lib/transliteration/latin-ukrainian";

export interface CandidateNameFieldChangeOptions {
  /** Create forms normalize typed name parts; profile edits keep stored spelling. */
  normalizeNameParts?: boolean;
}

function asString(value: CandidateFieldValue | undefined): string {
  if (value === undefined || value === null) return "";
  return String(value);
}

function withNameParts(
  values: Record<string, CandidateFieldValue>,
  fullName: string
): Record<string, CandidateFieldValue> {
  const parts = splitCandidateNameParts(fullName);

  return {
    ...values,
    firstName: parts.firstName,
    lastName: parts.lastName,
    patronymic: parts.patronymic ?? "",
  };
}

/**
 * Keeps both name fields in sync while the form is being edited. Transliteration
 * works in both directions; a manual English spelling stays authoritative and
 * clearing it restores automatic transliteration.
 */
export function applyCandidateNameFieldChange(
  values: CandidateFieldFormValues,
  key: string,
  value: CandidateFieldValue,
  options: CandidateNameFieldChangeOptions = {}
): Record<string, CandidateFieldValue> {
  if ((CANDIDATE_NAME_PART_KEYS as readonly string[]).includes(key)) {
    const normalizedValue =
      options.normalizeNameParts && typeof value === "string"
        ? normalizeCandidateNamePart(value)
        : value;
    const partUpdate: Record<string, CandidateFieldValue> = { [key]: normalizedValue };
    const fullName = composeCandidateFullName({ ...values, ...partUpdate });

    if (!fullName) {
      return { ...partUpdate, fullName: "", fullNameEn: "", fullNameEnSource: "auto" };
    }

    const resolved = resolveCandidateNameFields(fullName, {
      fullNameEn: asString(values.fullNameEn),
      fullNameEnSource: values.fullNameEnSource === "manual" ? "manual" : "auto",
    });

    return {
      ...partUpdate,
      fullName: resolved.fullName,
      fullNameEn: resolved.fullNameEn,
      fullNameEnSource: resolved.fullNameEnSource,
    };
  }

  if (key !== "fullName" && key !== "fullNameEn" && key !== "fullNameEnSource") {
    return { [key]: value };
  }

  const previous = {
    fullName: asString(values.fullName),
    fullNameEn: asString(values.fullNameEn),
    fullNameEnSource:
      values.fullNameEnSource === "manual" ? ("manual" as const) : ("auto" as const),
  } satisfies Pick<Candidate, "fullName" | "fullNameEn" | "fullNameEnSource">;

  const update: Partial<Pick<Candidate, "fullName" | "fullNameEn" | "fullNameEnSource">> = {};
  if (key === "fullName") {
    const fullName = asString(value);
    update.fullName = fullName;

    // Do not replace characters inside the field that is being typed in. The
    // service layer normalizes a Latin primary name into Ukrainian on submit.
    if (detectNameScript(fullName) === "latin") {
      return withNameParts(
        {
          fullName,
          fullNameEn: fullName.trim(),
          fullNameEnSource: "auto",
        },
        fullName
      );
    }
  } else if (key === "fullNameEn") {
    const fullNameEn = asString(value);
    update.fullNameEn = fullNameEn;

    if (detectNameScript(fullNameEn) === "cyrillic") {
      return {
        fullName: fullNameEn.trim(),
        fullNameEn,
        fullNameEnSource: "auto",
      };
    }
  } else {
    update.fullNameEnSource = value === "manual" ? "manual" : "auto";
  }

  const resolved = resolveCandidateNameUpdate(update, previous) as Record<
    string,
    CandidateFieldValue
  >;

  return key === "fullName"
    ? withNameParts(resolved, asString(resolved.fullName))
    : resolved;
}
