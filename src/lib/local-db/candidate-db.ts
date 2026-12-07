import {
  applyCandidateLifecycleTimestamps,
  recordCandidateArchive,
  recordCandidateCreated,
  recordCandidateMutation,
} from "@/features/analytics/services/analytics-write.service";
import type { AnalyticsActor } from "@/features/analytics/types/analytics.types";
import { DEFAULT_AUTOMATION_STATE } from "@/features/candidates/constants/automation.constants";
import {
  DEFAULT_CANDIDATE_BASE_ID,
  normalizeCandidateBaseId,
} from "@/features/candidates/constants/candidate-bases";
import type { CandidateExtensionPatch } from "@/features/candidates/types/candidate-extension.types";
import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import type { CandidateInteraction } from "@/features/candidates/types/candidate-interaction.types";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import { canAccessBase } from "@/features/candidates/utils/candidate-access";
import { applyCandidateExtensionUpdate } from "@/features/candidates/utils/candidate-extension-update";
import { ensureCandidateNameFields } from "@/features/candidates/utils/candidate-name";
import { keywordMatches } from "@/features/candidates/utils/candidate-keywords";
import { matchesCandidateSearch } from "@/features/candidates/utils/candidate-search";
import { canonicalizePhone } from "@/lib/duplicate-detection/normalize-phone";
import { getSafeAvatarDataUrl, getSafeAvatarUrl } from "@/lib/urls/avatar-url";
import type { GetAllCandidatesOptions } from "@/lib/local-db/candidate-db.types";
import {
  countCandidateRows,
  deleteCandidateRow,
  getCandidateRow,
  insertInteractionRow,
  listCandidateRows,
  listInteractionPayloads,
  upsertCandidateRow,
} from "@/lib/local-db/store";
import type { CandidateRow } from "@/lib/local-db/store";

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

function normalizeCandidate(value: unknown): Candidate | null {
  const record = asRecord(value);
  if (!record || typeof record.id !== "string" || typeof record.fullName !== "string") {
    return null;
  }

  const candidate: Candidate = {
    ...(record as unknown as Candidate),
    id: record.id,
    base: normalizeCandidateBaseId(record.base) ?? DEFAULT_CANDIDATE_BASE_ID,
    fullName: record.fullName,
    fullNameEn: asString(record.fullNameEn),
    fullNameEnSource: record.fullNameEnSource === "manual" ? "manual" : "auto",
    initials: asString(record.initials),
    age: typeof record.age === "number" ? record.age : 0,
    phone: asString(record.phone),
    email: asString(record.email),
    position: asString(record.position),
    recruiter: asString(record.recruiter),
    stage: (asString(record.stage, "created") || "created") as CandidateStage,
    risk: record.risk === "moderate" || record.risk === "high" ? record.risk : "not_risky",
    riskReason: asString(record.riskReason),
    riskReasons: asStringArray(record.riskReasons),
    city: asString(record.city),
    district: asString(record.district),
    availableFrom: asString(record.availableFrom),
    keywords: asStringArray(record.keywords),
    documents: Array.isArray(record.documents)
      ? (record.documents as Candidate["documents"])
      : [],
    timeline: Array.isArray(record.timeline) ? (record.timeline as Candidate["timeline"]) : [],
    activityTimeline: Array.isArray(record.activityTimeline)
      ? (record.activityTimeline as Candidate["activityTimeline"])
      : [],
    interactions: Array.isArray(record.interactions)
      ? (record.interactions as Candidate["interactions"])
      : [],
    automation:
      (record.automation as Candidate["automation"] | undefined) ?? {
        ...DEFAULT_AUTOMATION_STATE,
      },
    createdAt: asString(record.createdAt, new Date().toISOString()),
    avatarColor: asString(record.avatarColor),
    avatarDataUrl: getSafeAvatarDataUrl(record.avatarDataUrl) ?? undefined,
    avatarUrl: getSafeAvatarUrl(record.avatarUrl) ?? undefined,
  };

  return ensureCandidateNameFields(candidate);
}

function parsePayload<T>(payload: string): T | null {
  try {
    return JSON.parse(payload) as T;
  } catch {
    return null;
  }
}

async function readInteractions(candidateId: string): Promise<CandidateInteraction[]> {
  const rows = await listInteractionPayloads(candidateId);

  return rows
    .map((row) => parsePayload<CandidateInteraction>(row.payload))
    .filter((entry): entry is CandidateInteraction => Boolean(entry?.id));
}

function mergeInteractions(
  primary: CandidateInteraction[],
  additional: CandidateInteraction[]
): CandidateInteraction[] {
  const byId = new Map<string, CandidateInteraction>();
  for (const interaction of [...primary, ...additional]) {
    if (!byId.has(interaction.id)) {
      byId.set(interaction.id, interaction);
    }
  }
  return [...byId.values()].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt)
  );
}

function rowToCandidate(row: CandidateRow): Candidate | null {
  const candidate = normalizeCandidate(parsePayload<unknown>(row.payload));
  return candidate ? ensureCandidateNameFields(candidate) : null;
}

async function insertInteractionRecords(
  candidateId: string,
  interactions: CandidateInteraction[]
): Promise<void> {
  for (const interaction of interactions) {
    if (!interaction?.id) continue;
    await insertInteractionRow({
      id: interaction.id,
      candidate_id: candidateId,
      created_at: interaction.createdAt ?? new Date().toISOString(),
      payload: JSON.stringify(interaction),
    });
  }
}

async function writeCandidate(candidate: Candidate, archived: boolean): Promise<void> {
  const updatedAt = new Date().toISOString();
  const stored = { ...candidate, updatedAt };

  await upsertCandidateRow({
    id: stored.id,
    base: stored.base,
    phone: stored.phone,
    email: stored.email,
    fullName: stored.fullName,
    stage: stored.stage,
    createdAt: stored.createdAt,
    archived,
    payload: JSON.stringify(stored),
    updatedAt,
  });

  await insertInteractionRecords(stored.id, stored.interactions ?? []);
}

function actorFromCandidate(candidate: Candidate): AnalyticsActor | undefined {
  const created = candidate.interactions?.find(
    (interaction) => interaction.type === "candidate_created"
  );
  if (!created) return undefined;

  return {
    userId: created.actorId,
    userName: created.actorName,
    actorId: created.actorId,
    actorName: created.actorName,
  };
}

function prepareStoredCandidate(value: unknown): Candidate {
  const candidate = normalizeCandidate(value);
  if (!candidate) {
    throw new Error("Invalid candidate payload.");
  }

  return {
    ...candidate,
    id: candidate.id || `local-${Date.now()}`,
    createdAt: candidate.createdAt || new Date().toISOString(),
  };
}

export function isCandidatePayload(value: unknown): value is Candidate {
  return normalizeCandidate(value) !== null;
}

export async function listCandidates(
  options: GetAllCandidatesOptions = {}
): Promise<Candidate[]> {
  const rows = await listCandidateRows(options.includeArchived === true);
  const search = options.search?.trim() ?? "";
  const keywords = options.keywords?.trim() ?? "";

  const candidates = await Promise.all(
    rows.map(async (row) => {
      const candidate = rowToCandidate(row);
      if (!candidate) return null;
      return {
        ...candidate,
        interactions: mergeInteractions(
          candidate.interactions ?? [],
          await readInteractions(candidate.id)
        ),
      } satisfies Candidate;
    })
  );

  return candidates
    .filter((candidate): candidate is Candidate => Boolean(candidate))
    .filter((candidate) => {
      if (options.baseId && candidate.base !== options.baseId) return false;
      if (!canAccessBase(candidate.base, options.allowedBaseIds ?? null)) return false;
      if (search && !matchesCandidateSearch(candidate, search)) return false;
      if (keywords && !keywordMatches(candidate.keywords, keywords)) return false;
      return true;
    });
}

export async function getCandidate(id: string): Promise<Candidate | null> {
  const row = await getCandidateRow(id);
  if (!row) return null;

  const candidate = rowToCandidate(row);
  if (!candidate) return null;

  return {
    ...candidate,
    interactions: mergeInteractions(
      candidate.interactions ?? [],
      await readInteractions(id)
    ),
  };
}

export async function insertCandidate(
  value: unknown,
  actor?: AnalyticsActor | null
): Promise<Candidate> {
  const prepared = prepareStoredCandidate(value);
  const candidate = applyCandidateLifecycleTimestamps(
    null,
    prepared,
    prepared.createdAt || new Date().toISOString()
  );

  await writeCandidate(candidate, false);
  await recordCandidateCreated(candidate, actor ?? actorFromCandidate(candidate));
  return (await getCandidate(candidate.id)) ?? candidate;
}

export async function insertCandidates(
  values: unknown[],
  actor?: AnalyticsActor | null
): Promise<{ inserted: number; skipped: number }> {
  let inserted = 0;
  let skipped = 0;

  for (const value of values) {
    let candidate: Candidate;
    try {
      candidate = prepareStoredCandidate(value);
    } catch {
      skipped += 1;
      continue;
    }

    if ((await getCandidate(candidate.id)) || (await findDuplicateByPhone(candidate.phone))) {
      skipped += 1;
      continue;
    }

    const withTimestamps = applyCandidateLifecycleTimestamps(
      null,
      candidate,
      candidate.createdAt || new Date().toISOString()
    );
    await writeCandidate(withTimestamps, false);
    await recordCandidateCreated(withTimestamps, actor ?? actorFromCandidate(withTimestamps));
    inserted += 1;
  }

  return { inserted, skipped };
}

export async function findDuplicateByPhone(
  phone: string,
  excludeCandidateId?: string,
  allowedBaseIds?: string[] | null
): Promise<Candidate | null> {
  const normalized = canonicalizePhone(phone);
  if (!normalized) return null;

  return (
    (
      await listCandidates({
        includeArchived: true,
        allowedBaseIds: allowedBaseIds ?? null,
      })
    ).find((candidate) => {
      if (excludeCandidateId && candidate.id === excludeCandidateId) return false;
      return canonicalizePhone(candidate.phone) === normalized;
    }) ?? null
  );
}

function extensionFromCandidate(candidate: Candidate): CandidateExtensionPatch {
  return {
    documents: candidate.documents,
    timeline: candidate.timeline,
    activityTimeline: candidate.activityTimeline,
    interactions: candidate.interactions,
    automation: candidate.automation,
    fieldValues: candidate.fieldValues,
    age: candidate.age,
    district: candidate.district,
    availableFrom: candidate.availableFrom,
    experience: candidate.experience,
    riskReason: candidate.riskReason,
    riskReasons: candidate.riskReasons,
    avatarColor: candidate.avatarColor,
    referralId: candidate.referralId,
    referralDepartment: candidate.referralDepartment,
    referralNotes: candidate.referralNotes,
    duplicateOfCandidateId: candidate.duplicateOfCandidateId,
    initials: candidate.initials,
  };
}

function applyUpdate(
  previous: Candidate,
  updates: Partial<Candidate>,
  actor: WorkflowActor | AnalyticsActor | undefined
): Candidate {
  const workflowActor: WorkflowActor | undefined = actor
    ? {
        userId: actor.userId,
        userName: actor.userName,
        userInitials: "",
        userAvatarColor: "",
      }
    : undefined;
  const { candidate } = applyCandidateExtensionUpdate(
    extensionFromCandidate(previous),
    updates,
    workflowActor,
    previous
  );
  return ensureCandidateNameFields(candidate);
}

export async function updateCandidate(
  id: string,
  updates: Partial<Candidate>,
  actor?: WorkflowActor | AnalyticsActor
): Promise<Candidate | null> {
  const previous = await getCandidate(id);
  if (!previous) return null;

  const now = new Date().toISOString();
  const applied = applyUpdate(previous, updates, actor);
  const next = applyCandidateLifecycleTimestamps(previous, applied, now);

  await writeCandidate(next, false);
  await recordCandidateMutation(previous, next, actor, now);
  return getCandidate(id);
}

export async function moveCandidateStage(
  id: string,
  stage: CandidateStage,
  actor?: WorkflowActor | AnalyticsActor
): Promise<Candidate | null> {
  return updateCandidate(id, { stage }, actor);
}

export async function setArchived(
  id: string,
  archived: boolean,
  actor?: AnalyticsActor
): Promise<Candidate | null> {
  const candidate = await getCandidate(id);
  if (!candidate) return null;

  const now = new Date().toISOString();
  await writeCandidate(candidate, archived);
  await recordCandidateArchive(candidate, archived, actor, now);
  return getCandidate(id);
}

export async function removeCandidate(id: string): Promise<boolean> {
  return deleteCandidateRow(id);
}

export async function appendInteraction(
  interaction: CandidateInteraction
): Promise<CandidateInteraction | null> {
  const candidate = await getCandidate(interaction.candidateId);
  if (!candidate) return null;

  await insertInteractionRow({
    id: interaction.id,
    candidate_id: interaction.candidateId,
    created_at: interaction.createdAt ?? new Date().toISOString(),
    payload: JSON.stringify(interaction),
  });

  return interaction;
}

export async function patchExtension(
  id: string,
  patch: CandidateExtensionPatch,
  actor?: AnalyticsActor
): Promise<Candidate | null> {
  const previous = await getCandidate(id);
  if (!previous) return null;

  const next = ensureCandidateNameFields({ ...previous, ...patch });
  const now = new Date().toISOString();
  await writeCandidate(next, false);
  await recordCandidateMutation(previous, next, actor, now);
  return getCandidate(id);
}

export async function candidateCount(): Promise<number> {
  return countCandidateRows();
}
