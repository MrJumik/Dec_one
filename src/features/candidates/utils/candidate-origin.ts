import type { Candidate } from "@/features/candidates/types/candidate.types";

export const CANDIDATE_ORIGIN_KEYS = [
  "manual",
  "cv",
  "utility",
  "googleForms",
  "googleSheets",
  "application",
  "linkedin",
  "workUa",
  "djinni",
  "referral",
  "telegram",
  "website",
  "other",
  "custom",
  "unknown",
] as const;

export type CandidateOriginKey = (typeof CANDIDATE_ORIGIN_KEYS)[number];

export interface CandidateOrigin {
  key: CandidateOriginKey;
  /** Present only for values that are not part of the translated catalog. */
  label?: string;
}

function normalize(value: unknown): string {
  return typeof value === "string" ? value.trim().toLocaleLowerCase() : "";
}

const CREATED_FROM_KEYS: Readonly<Record<string, CandidateOriginKey>> = {
  manual: "manual",
  manual_entry: "manual",
  cv: "cv",
  cv_upload: "cv",
  cv_reader: "cv",
  resume: "cv",
  bridge: "utility",
  bridge_api: "utility",
  chrome_extension: "utility",
  extension: "utility",
  utility: "utility",
  google_form: "googleForms",
  google_forms: "googleForms",
  google_sheet: "googleSheets",
  google_sheets: "googleSheets",
  application: "application",
  linkedin: "linkedin",
  work_ua: "workUa",
  djinni: "djinni",
  referral: "referral",
  telegram: "telegram",
  website: "website",
  other: "other",
};

const SOURCE_KEYS: Readonly<Record<string, CandidateOriginKey>> = {
  manual: "manual",
  linkedin: "linkedin",
  work_ua: "workUa",
  djinni: "djinni",
  referral: "referral",
  telegram: "telegram",
  website: "website",
  other: "other",
  google_forms: "googleForms",
  google_sheets: "googleSheets",
  application: "application",
};

/** Resolves a stable translation key for the block that shows where a candidate came from. */
export function getCandidateOrigin(
  candidate: Pick<Candidate, "createdFrom" | "source" | "sourceId" | "sourceLabel">
): CandidateOrigin {
  const createdFrom = normalize(candidate.createdFrom);
  if (createdFrom) {
    const key = CREATED_FROM_KEYS[createdFrom];
    if (key) return { key };
    return { key: "custom", label: candidate.createdFrom?.trim() };
  }

  const sourceId = normalize(candidate.sourceId) || normalize(candidate.source);
  if (sourceId) {
    const key = SOURCE_KEYS[sourceId];
    if (key) return { key };
    return { key: "custom", label: candidate.sourceLabel ?? candidate.sourceId ?? candidate.source };
  }

  return { key: "manual" };
}
