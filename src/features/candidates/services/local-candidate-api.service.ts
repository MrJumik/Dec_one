"use client";

import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import type { CandidateInteraction } from "@/features/candidates/types/candidate-interaction.types";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import { canonicalizePhone } from "@/lib/duplicate-detection/normalize-phone";
import type { GetAllCandidatesOptions } from "@/lib/local-db/candidate-db.types";
import { DuplicateCandidateError } from "@/lib/repositories/errors/duplicate-candidate.error";

const BASE_PATH = "/api/local/candidates";

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as {
    data?: T;
    code?: string;
    message?: string;
    candidate?: Candidate;
  } | null;

  if (!response.ok) {
    if (payload?.code === "DUPLICATE_CANDIDATE" && payload.candidate) {
      throw new DuplicateCandidateError(payload.candidate);
    }
    throw new Error(payload?.message ?? `Local storage request failed (${response.status}).`);
  }

  return payload?.data ?? (null as T);
}

const jsonHeaders: HeadersInit = { "content-type": "application/json" };

async function list(options: GetAllCandidatesOptions = {}): Promise<Candidate[]> {
  const params = new URLSearchParams();
  if (options.includeArchived) params.set("includeArchived", "true");
  if (options.search) params.set("search", options.search);
  if (options.baseId) params.set("baseId", options.baseId);
  if (options.keywords) params.set("keywords", options.keywords);

  const query = params.size ? `?${params.toString()}` : "";
  return parseResponse<Candidate[]>(await fetch(`${BASE_PATH}${query}`, { headers: jsonHeaders }));
}

async function getById(id: string): Promise<Candidate | null> {
  return parseResponse<Candidate | null>(
    await fetch(`${BASE_PATH}/${encodeURIComponent(id)}`, { headers: jsonHeaders })
  );
}

async function create(candidate: Candidate, allowDuplicate = false): Promise<Candidate> {
  const query = allowDuplicate ? "?allowDuplicate=true" : "";
  return parseResponse<Candidate>(
    await fetch(`${BASE_PATH}${query}`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(candidate),
    })
  );
}

async function update(
  id: string,
  updates: Partial<Candidate>,
  actor?: WorkflowActor
): Promise<Candidate> {
  return parseResponse<Candidate>(
    await fetch(`${BASE_PATH}/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify({ updates, actor }),
    })
  );
}

async function moveStage(
  id: string,
  stage: CandidateStage,
  actor?: WorkflowActor
): Promise<Candidate> {
  return update(id, { stage }, actor);
}

async function setArchived(id: string, archived: boolean): Promise<Candidate | null> {
  return parseResponse<Candidate | null>(
    await fetch(`${BASE_PATH}/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify({ action: archived ? "archive" : "restore" }),
    })
  );
}

async function remove(id: string): Promise<boolean> {
  const payload = await parseResponse<{ removed: boolean }>(
    await fetch(`${BASE_PATH}/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: jsonHeaders,
    })
  );
  return payload.removed;
}

async function findDuplicate(
  phone: string,
  excludeCandidateId?: string
): Promise<Candidate | null> {
  const normalized = canonicalizePhone(phone);
  const candidates = await list({ includeArchived: true });

  return (
    candidates.find((candidate) => {
      if (excludeCandidateId && candidate.id === excludeCandidateId) return false;
      return canonicalizePhone(candidate.phone) === normalized;
    }) ?? null
  );
}

async function recordInteraction(interaction: CandidateInteraction): Promise<CandidateInteraction> {
  return parseResponse<CandidateInteraction>(
    await fetch(`${BASE_PATH}/${encodeURIComponent(interaction.candidateId)}/interactions`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify(interaction),
    })
  );
}

async function patchExtension(id: string, patch: Partial<Candidate>): Promise<Candidate> {
  return parseResponse<Candidate>(
    await fetch(`${BASE_PATH}/${encodeURIComponent(id)}/extension`, {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify(patch),
    })
  );
}

async function importFromBrowser(candidates: Candidate[]): Promise<{ inserted: number; skipped: number }> {
  return parseResponse<{ inserted: number; skipped: number }>(
    await fetch(`${BASE_PATH}/import`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ candidates }),
    })
  );
}

export const localCandidateApi = {
  list,
  getById,
  create,
  update,
  moveStage,
  setArchived,
  remove,
  findDuplicate,
  recordInteraction,
  patchExtension,
  importFromBrowser,
};
