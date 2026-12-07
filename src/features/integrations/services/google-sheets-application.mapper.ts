import type { Application } from "@/features/applications/types/application.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { CandidateOwner } from "@/features/candidates/types/candidate-import.types";
import { DEFAULT_AUTOMATION_STATE } from "@/features/candidates/constants/automation.constants";
import { DEFAULT_CANDIDATE_BASE_ID } from "@/features/candidates/constants/candidate-bases";
import { getInitials } from "@/features/candidates/utils/candidate-helpers";
import { resolveCandidateNameFields } from "@/features/candidates/utils/candidate-name";
import { encodeCandidateNotes } from "@/lib/candidates/candidate-import-meta";
import type { GoogleSheetsImportRow } from "@/lib/google/google-sheets.types";
import type { CreateApplicationInput } from "@/lib/repositories/application.repository";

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

function buildQuestionnaireFromRow(row: GoogleSheetsImportRow): Record<string, string> {
  const questionnaire = { ...row.questionnaire };

  if (row.birthDate) {
    questionnaire["Birth Date"] = row.birthDate;
  }

  if (row.resumeUrl) {
    questionnaire["Resume URL"] = row.resumeUrl;
  }

  return questionnaire;
}

export function mapSheetRowToApplicationInput(row: GoogleSheetsImportRow): CreateApplicationInput {
  return {
    fullName: row.fullName.trim() || "Unknown",
    phone: row.phone.trim(),
    email: row.email.trim(),
    vacancy: row.appliedPosition.trim() || "Unassigned",
    source: "google_sheets",
    questionnaire: buildQuestionnaireFromRow(row),
    importedAt: row.submissionDate
      ? new Date(row.submissionDate).toISOString()
      : new Date().toISOString(),
  };
}

export function mapApplicationToCandidate(
  application: Application,
  owner: CandidateOwner,
): Candidate {
  const questionnaire = application.questionnaireAnswers.reduce<Record<string, string>>(
    (accumulator, answer) => {
      accumulator[answer.questionKey] = answer.answer;
      return accumulator;
    },
    {},
  );

  const importMeta = {
    birthDate: questionnaire["Birth Date"],
    resumeUrl: questionnaire["Resume URL"],
    importedAt: application.importedAt,
    createdFrom: "Application",
    questionnaire,
    poolStatus: "assigned" as const,
    owner,
  };

  const id = `new-${crypto.randomUUID()}`;
  const createdAt = application.submittedAt.slice(0, 10);

  return {
    id,
    base: DEFAULT_CANDIDATE_BASE_ID,
    keywords: [],
    interactions: [],
    ...resolveCandidateNameFields(application.candidateName),
    initials: getInitials(application.candidateName),
    age: 0,
    phone: application.candidatePhone,
    email: application.candidateEmail,
    position: application.positionTitle,
    recruiter: owner.name,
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
    questionnaire,
    poolStatus: "assigned",
    owner,
    importedAt: application.importedAt,
    createdFrom: "Application",
    birthDate: questionnaire["Birth Date"],
    resumeUrl: questionnaire["Resume URL"],
  };
}
