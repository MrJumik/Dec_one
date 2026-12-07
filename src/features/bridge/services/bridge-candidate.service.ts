import { DEFAULT_AUTOMATION_STATE } from "@/features/candidates/constants/automation.constants";
import {
  DEFAULT_CANDIDATE_BASE_ID,
  normalizeCandidateBaseId,
} from "@/features/candidates/constants/candidate-bases";
import {
  extractKeywordsFromFreeText,
  normalizeKeywords,
} from "@/features/candidates/utils/candidate-keywords";
import { ensureCandidateNameFields } from "@/features/candidates/utils/candidate-name";
import type {
  Candidate,
  CandidateDocument,
  CandidateRisk,
  CandidateSource,
  CandidateStage,
} from "@/features/candidates/types/candidate.types";
import { getSafeAvatarDataUrl, getSafeAvatarUrl } from "@/lib/urls/avatar-url";

export interface BuildBridgeCandidateInput {
  fullName: string;
  phone?: string;
  profileUrl?: string;
  email?: string;
  age?: number;
  base: string;
  stage: CandidateStage;
  position: string;
  recruiter: string;
  city?: string;
  district?: string;
  availableFrom?: string;
  experience?: string;
  keywords?: readonly string[];
  source?: CandidateSource;
  seniority?: Candidate["seniority"];
  rejectionReasonId?: string;
  vacancyId?: string;
  departmentId?: string;
  notes?: string;
  resumeUrl?: string;
  documents?: readonly CandidateDocument[];
  avatarUrl?: string;
  avatarDataUrl?: string;
  actorId: string;
  actorName: string;
}

/**
 * Server counterpart of the candidate shape built by the create form. The
 * persistence, duplicate and access rules are applied by the shared
 * `createPersistedCandidate` workflow, exactly as for the local API.
 */
export function buildBridgeCandidate(input: BuildBridgeCandidateInput): Candidate {
  const createdAt = new Date().toISOString();
  const id = `new-${Date.now()}`;
  const risk: CandidateRisk = "not_risky";
  const derivedKeywords = extractKeywordsFromFreeText(
    [input.experience, input.notes, input.position].filter(Boolean).join("\n")
  );
  const keywords = normalizeKeywords([...(input.keywords ?? []), ...derivedKeywords]);

  return ensureCandidateNameFields({
    id,
    base: normalizeCandidateBaseId(input.base) ?? DEFAULT_CANDIDATE_BASE_ID,
    fullName: input.fullName.trim(),
    initials: "",
    age: input.age ?? 0,
    phone: (input.phone ?? "").trim(),
    email: (input.email ?? "").trim(),
    position: input.position,
    recruiter: input.recruiter,
    stage: input.stage,
    risk,
    riskReason: "",
    riskReasons: [],
    city: (input.city ?? "").trim(),
    district: (input.district ?? "").trim(),
    availableFrom: (input.availableFrom ?? "").trim(),
    notes: input.notes?.trim() || undefined,
    source: input.source,
    sourceId: input.source,
    seniority: input.seniority,
    rejectionReasonId: input.rejectionReasonId,
    vacancyId: input.vacancyId,
    departmentId: input.departmentId,
    experience: (input.experience ?? "").trim(),
    keywords,
    documents: input.documents ? [...input.documents] : [],
    timeline: [],
    activityTimeline: [
      {
        id: `activity-${id}-created`,
        type: "candidate_created",
        title: "Candidate Created",
        description: `${input.fullName.trim()} added to ${input.position} pipeline.`,
        date: createdAt.slice(0, 10),
        time: createdAt.slice(11, 16),
        user: input.actorName,
        tone: "neutral" as const,
      },
    ],
    interactions: [
      {
        id: `interaction-${id}-created`,
        candidateId: id,
        type: "candidate_created" as const,
        actorId: input.actorId,
        actorName: input.actorName,
        createdAt,
        stage: "created" as const,
        details: "Created through the bridge API.",
      },
    ],
    automation: { ...DEFAULT_AUTOMATION_STATE },
    createdAt,
    avatarColor: "bg-primary/15 text-primary",
    avatarDataUrl: getSafeAvatarDataUrl(input.avatarDataUrl) ?? undefined,
    avatarUrl: getSafeAvatarUrl(input.avatarUrl) ?? undefined,
    resumeUrl: input.resumeUrl?.trim() || undefined,
    profileUrl: input.profileUrl?.trim() || undefined,
    createdFrom: "bridge_api",
    fieldValues: {
      base: normalizeCandidateBaseId(input.base) ?? DEFAULT_CANDIDATE_BASE_ID,
      keywords,
    },
  });
}
