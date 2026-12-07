import { ANALYTICS_SOURCES } from "@/features/analytics/constants/analytics-catalogs";
import type { Candidate, CandidateSource, CandidateStage } from "@/features/candidates/types/candidate.types";
import {
  CANDIDATE_NAME_PART_KEYS,
  composeCandidateFullName,
  normalizeCandidateNamePart,
  splitCandidateNameParts,
} from "@/features/candidates/utils/candidate-name-parts";
import type {
  CandidateFieldFormValues,
  CandidateFieldValue,
  SystemCandidateFieldKey,
} from "@/features/candidate-fields/types/candidate-fields.types";

const CORE_FIELD_KEYS = new Set<string>([
  "base",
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
  "experience",
  "keywords",
  "notes",
  "seniority",
  "source",
  "sourceId",
  "sourceLabel",
  "rejectionReasonId",
  "vacancyId",
  "departmentId",
  "firstContactAt",
  "offerAcceptedAt",
]);

const ANALYTICS_SOURCE_IDS = new Set<string>(
  ANALYTICS_SOURCES.map((source) => source.id)
);

function asCandidateSource(value: unknown): CandidateSource | undefined {
  return typeof value === "string" && ANALYTICS_SOURCE_IDS.has(value)
    ? (value as CandidateSource)
    : undefined;
}

function asString(value: CandidateFieldValue): string {
  if (value === undefined || value === null) return "";
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

function asNumber(value: CandidateFieldValue): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value) || 0;
  return 0;
}

function asBoolean(value: CandidateFieldValue): boolean {
  return value === true;
}

function toDateInputValue(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return trimmed.slice(0, 10);
  return date.toISOString().slice(0, 10);
}

function toIsoDate(value: CandidateFieldValue): string | undefined {
  const raw = asString(value).trim();
  if (!raw) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return `${raw}T00:00:00.000Z`;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

function toOptionalString(value: CandidateFieldValue): string | undefined {
  const normalized = asString(value).trim();
  return normalized ? normalized : undefined;
}

export function candidateToFormValues(candidate: Candidate): CandidateFieldFormValues {
  const customValues = candidate.fieldValues ?? {};
  const nameParts = splitCandidateNameParts(candidate.fullName);

  return {
    base: candidate.base,
    fullName: candidate.fullName,
    fullNameEn: candidate.fullNameEn,
    fullNameEnSource: candidate.fullNameEnSource,
    age: candidate.age,
    phone: candidate.phone,
    email: candidate.email,
    city: candidate.city,
    district: candidate.district,
    position: candidate.position,
    recruiter: candidate.recruiter,
    stage: candidate.stage,
    risk: candidate.risk,
    experience: candidate.experience,
    keywords: candidate.keywords ?? [],
    notes: candidate.notes ?? "",
    isRecommended:
      customValues.isRecommended === true ||
      (candidate.source === "referral" &&
        Boolean(
          (customValues.recommenderFullName as string | undefined)?.trim() ||
            candidate.referralEmployeeName?.trim()
        )),
    recommenderFullName:
      asString(customValues.recommenderFullName) || candidate.referralEmployeeName || "",
    relativesInRF: customValues.relativesInRF ?? false,
    workedInTOT: customValues.workedInTOT ?? false,
    reserveMissing: customValues.reserveMissing ?? false,
    skills: (customValues.skills as string[]) ?? [],
    salaryExpectation: (customValues.salaryExpectation as number) ?? 0,
    ...customValues,
    firstName: asString(customValues.firstName) || nameParts.firstName,
    lastName: asString(customValues.lastName) || nameParts.lastName,
    patronymic: asString(customValues.patronymic) || nameParts.patronymic || "",
    seniority: candidate.seniority ?? customValues.seniority ?? "",
    sourceId: candidate.sourceId ?? candidate.source ?? customValues.sourceId ?? "",
    sourceLabel: candidate.sourceLabel ?? customValues.sourceLabel ?? "",
    rejectionReasonId:
      candidate.rejectionReasonId ?? candidate.rejectionReasonLabel ?? customValues.rejectionReasonId ?? "",
    vacancyId: candidate.vacancyId ?? customValues.vacancyId ?? "",
    departmentId: candidate.departmentId ?? customValues.departmentId ?? "",
    firstContactAt: toDateInputValue(candidate.firstContactAt ?? customValues.firstContactAt),
    offerAcceptedAt: toDateInputValue(candidate.offerAcceptedAt ?? customValues.offerAcceptedAt),
  };
}

export function areFormValuesEqual(
  a: CandidateFieldFormValues,
  b: CandidateFieldFormValues
): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function areCandidateProfilesEqual(a: Candidate, b: Candidate): boolean {
  if (a.id !== b.id) {
    return false;
  }

  if (!areFormValuesEqual(candidateToFormValues(a), candidateToFormValues(b))) {
    return false;
  }

  if (a.notes !== b.notes) {
    return false;
  }

  if (a.poolStatus !== b.poolStatus) {
    return false;
  }

  if (a.owner?.id !== b.owner?.id) {
    return false;
  }

  if (JSON.stringify(a.documents) !== JSON.stringify(b.documents)) {
    return false;
  }

  if (JSON.stringify(a.timeline) !== JSON.stringify(b.timeline)) {
    return false;
  }

  if (JSON.stringify(a.activityTimeline) !== JSON.stringify(b.activityTimeline)) {
    return false;
  }

  return JSON.stringify(a.automation) === JSON.stringify(b.automation);
}

export function formValuesToCandidatePatch(
  values: CandidateFieldFormValues,
  existing?: Candidate
): Partial<Candidate> {
  const fieldValues: Record<string, CandidateFieldValue> = {
    ...(existing?.fieldValues ?? {}),
  };

  for (const [key, value] of Object.entries(values)) {
    if (!CORE_FIELD_KEYS.has(key)) {
      fieldValues[key] = value ?? null;
    }
  }

  for (const key of CORE_FIELD_KEYS) {
    if (key in values) {
      delete fieldValues[key];
    }
  }

  // CV parsing can populate name parts without going through the form's
  // change handler, so normalize them here for newly created candidates too.
  if (!existing) {
    for (const key of CANDIDATE_NAME_PART_KEYS) {
      fieldValues[key] = normalizeCandidateNamePart(asString(fieldValues[key]));
    }
  }

  fieldValues.relativesInRF = asBoolean(values.relativesInRF);
  fieldValues.workedInTOT = asBoolean(values.workedInTOT);
  fieldValues.reserveMissing = asBoolean(values.reserveMissing);
  if (values.skills !== undefined) {
    fieldValues.skills = Array.isArray(values.skills) ? values.skills : [];
  }
  if (values.salaryExpectation !== undefined) {
    fieldValues.salaryExpectation = asNumber(values.salaryExpectation);
  }

  const nameEnSource =
    values.fullNameEnSource === "manual"
      ? ("manual" as const)
      : ("auto" as const);
  const isRecommended = values.isRecommended === true;
  const recommenderFullName = asString(values.recommenderFullName).trim();
  const primaryFullName = asString(values.fullName);
  // Create forms collect the name as parts; profile edits keep the stored
  // primary spelling authoritative so legacy records are never rewritten.
  const fullName = existing
    ? primaryFullName
    : composeCandidateFullName(values) || primaryFullName;

  const sourceIdRaw = toOptionalString(values.sourceId);
  const sourceLabel = toOptionalString(values.sourceLabel);
  const resolvedSourceId = asCandidateSource(sourceIdRaw);
  const resolvedSource = isRecommended
    ? ("referral" as const)
    : resolvedSourceId
      ? resolvedSourceId
      : sourceIdRaw === "other"
        ? ("other" as const)
        : existing?.source === "referral"
          ? undefined
          : existing?.source;

  const patch: Partial<Candidate> = {
    base: asString(values.base) || undefined,
    fullName,
    ...(values.fullNameEn !== undefined
      ? { fullNameEn: asString(values.fullNameEn).trim() }
      : {}),
    ...(values.fullNameEnSource !== undefined
      ? { fullNameEnSource: nameEnSource }
      : {}),
    age: asNumber(values.age),
    phone: asString(values.phone),
    email: asString(values.email),
    city: asString(values.city),
    district: asString(values.district),
    position: asString(values.position),
    recruiter: asString(values.recruiter),
    stage: asString(values.stage) as CandidateStage,
    risk: asString(values.risk) as Candidate["risk"],
    keywords: Array.isArray(values.keywords) ? values.keywords : [],
    experience: asString(values.experience),
    notes: asString(values.notes) || undefined,
    source: resolvedSource,
    referralEmployeeName: isRecommended
      ? recommenderFullName || undefined
      : existing?.source === "referral"
        ? undefined
        : existing?.referralEmployeeName,
    fieldValues: fieldValues as Candidate["fieldValues"],
  };

  if ("seniority" in values) {
    patch.seniority = (toOptionalString(values.seniority) as Candidate["seniority"]) ?? null;
  }
  if ("sourceId" in values) {
    patch.sourceId = isRecommended ? "referral" : sourceIdRaw;
  }
  if ("sourceLabel" in values) {
    patch.sourceLabel = sourceIdRaw === "other" ? sourceLabel : undefined;
  }
  if ("rejectionReasonId" in values) {
    const reasonId = toOptionalString(values.rejectionReasonId);
    patch.rejectionReasonId = reasonId;
    patch.rejectionReasonLabel = reasonId;
  }
  if ("vacancyId" in values) {
    patch.vacancyId = toOptionalString(values.vacancyId);
  }
  if ("departmentId" in values) {
    patch.departmentId = toOptionalString(values.departmentId);
  }
  if ("firstContactAt" in values) {
    patch.firstContactAt = toIsoDate(values.firstContactAt);
  }
  if ("offerAcceptedAt" in values) {
    patch.offerAcceptedAt = toIsoDate(values.offerAcceptedAt);
  }

  return patch;
}

export function isSystemFieldKey(key: string): key is SystemCandidateFieldKey {
  return (
    CORE_FIELD_KEYS.has(key) ||
    [
      "relativesInRF",
      "workedInTOT",
      "reserveMissing",
      "isRecommended",
      "recommenderFullName",
      "skills",
      "salaryExpectation",
    ].includes(key)
  );
}
