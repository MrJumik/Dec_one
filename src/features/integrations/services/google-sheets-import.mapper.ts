import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { CandidateImportMeta } from "@/features/candidates/types/candidate-import.types";
import { DEFAULT_AUTOMATION_STATE } from "@/features/candidates/constants/automation.constants";
import { DEFAULT_CANDIDATE_BASE_ID } from "@/features/candidates/constants/candidate-bases";
import { getInitials } from "@/features/candidates/utils/candidate-helpers";
import { resolveCandidateNameFields } from "@/features/candidates/utils/candidate-name";
import { encodeCandidateNotes } from "@/lib/candidates/candidate-import-meta";
import type { GoogleSheetsImportRow } from "@/lib/google/google-sheets.types";
import { SOURCE_SEED_IDS } from "@/lib/repositories/constants/recruitment-seeds";

const AVATAR_COLORS = [
  "bg-info",
  "bg-primary",
  "bg-[#a855f7]",
  "bg-warning",
  "bg-success",
  "bg-destructive/80",
  "bg-muted-foreground",
] as const;

function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash + seed.charCodeAt(index)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[hash];
}

function calculateAge(birthDate: string | undefined): number {
  if (!birthDate) {
    return 0;
  }

  const parsed = new Date(birthDate);
  if (Number.isNaN(parsed.getTime())) {
    return 0;
  }

  const today = new Date();
  let age = today.getFullYear() - parsed.getFullYear();
  const monthDelta = today.getMonth() - parsed.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && today.getDate() < parsed.getDate())) {
    age -= 1;
  }

  return Math.max(age, 0);
}

export function buildImportMetaFromSheetRow(row: GoogleSheetsImportRow): CandidateImportMeta {
  return {
    birthDate: row.birthDate || undefined,
    resumeUrl: row.resumeUrl || undefined,
    importedAt: new Date().toISOString(),
    createdFrom: "Google Forms",
    questionnaire: row.questionnaire,
    poolStatus: "new",
    owner: null,
  };
}

export function mapSheetRowToCandidate(row: GoogleSheetsImportRow): Candidate {
  const importMeta = buildImportMetaFromSheetRow(row);
  const createdAt = row.submissionDate || new Date().toISOString().slice(0, 10);
  const id = `new-${crypto.randomUUID()}`;

  const fullName = row.fullName.trim() || "Unknown Candidate";

  return {
    id,
    base: DEFAULT_CANDIDATE_BASE_ID,
    keywords: [],
    interactions: [],
    ...resolveCandidateNameFields(fullName),
    initials: getInitials(fullName),
    age: calculateAge(row.birthDate),
    phone: row.phone.trim(),
    email: row.email.trim(),
    position: row.appliedPosition.trim() || "Unassigned",
    recruiter: "",
    stage: "applied",
    risk: "not_risky",
    riskReason: "",
    riskReasons: [],
    city: "",
    district: "",
    availableFrom: createdAt,
    notes: encodeCandidateNotes(undefined, importMeta),
    source: "website",
    experience: "",
    documents: [],
    timeline: [],
    activityTimeline: [],
    automation: { ...DEFAULT_AUTOMATION_STATE },
    createdAt,
    avatarColor: pickAvatarColor(id),
    importMeta,
    questionnaire: row.questionnaire,
    poolStatus: "new",
    owner: null,
    importedAt: importMeta.importedAt,
    createdFrom: importMeta.createdFrom,
    birthDate: row.birthDate || undefined,
    resumeUrl: row.resumeUrl || undefined,
  };
}

export function getGoogleFormsSourceId(): string {
  return SOURCE_SEED_IDS.googleForm;
}
