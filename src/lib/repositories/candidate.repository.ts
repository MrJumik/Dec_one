import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import type { CandidateInteraction } from "@/features/candidates/types/candidate-interaction.types";
import { ensureCandidateNameFields } from "@/features/candidates/utils/candidate-name";
import type { GetAllCandidatesOptions } from "@/lib/local-db/candidate-db.types";
import { DuplicateCandidateError } from "@/lib/repositories/errors/duplicate-candidate.error";
import { RepositoryError } from "@/lib/repositories/errors/repository.error";
import {
  appendInteraction,
  findDuplicateByPhone,
  getCandidate,
  insertCandidate,
  listCandidates,
  moveCandidateStage,
  setArchived,
  updateCandidate,
} from "@/lib/local-db/candidate-db";

export interface CreateCandidateOptions {
  allowDuplicate?: boolean;
}

function requireCandidate(candidate: Candidate | null, code: string, id: string): Candidate {
  if (!candidate) {
    throw new RepositoryError(code, `Candidate ${id} not found`);
  }
  return candidate;
}

export const candidateRepository = {
  async getAll(options: GetAllCandidatesOptions = {}): Promise<Candidate[]> {
    return listCandidates(options);
  },

  async getById(id: string): Promise<Candidate | null> {
    return getCandidate(id);
  },

  async create(
    candidate: Candidate,
    options: CreateCandidateOptions = {}
  ): Promise<Candidate> {
    const normalized = ensureCandidateNameFields(candidate);

    if (!options.allowDuplicate) {
      const duplicate = await candidateRepository.findDuplicate(normalized.phone);
      if (duplicate) {
        throw new DuplicateCandidateError(duplicate);
      }
    }

    return insertCandidate(normalized);
  },

  async update(id: string, updates: Partial<Candidate>): Promise<Candidate> {
    const updated = await updateCandidate(id, updates);
    return requireCandidate(updated, "CANDIDATE_UPDATE_FAILED", id);
  },

  async archive(id: string): Promise<Candidate> {
    const archived = await setArchived(id, true);
    return requireCandidate(archived, "CANDIDATE_ARCHIVE_FAILED", id);
  },

  async restore(id: string): Promise<Candidate> {
    const restored = await setArchived(id, false);
    return requireCandidate(restored, "CANDIDATE_RESTORE_FAILED", id);
  },

  async search(query: string): Promise<Candidate[]> {
    return candidateRepository.getAll({ search: query });
  },

  async findDuplicate(
    phone: string,
    excludeCandidateId?: string
  ): Promise<Candidate | null> {
    return findDuplicateByPhone(phone, excludeCandidateId);
  },

  /** @deprecated Use findDuplicate */
  async findDuplicateByPhone(
    phone: string,
    excludeCandidateId?: string
  ): Promise<Candidate | null> {
    return candidateRepository.findDuplicate(phone, excludeCandidateId);
  },

  async moveStage(
    id: string,
    stage: CandidateStage,
    changedBy?: string
  ): Promise<Candidate> {
    // The actor is part of the workflow contract but the local store records it
    // through the candidate payload itself.
    void changedBy;
    const moved = await moveCandidateStage(id, stage);
    return requireCandidate(moved, "CANDIDATE_MOVE_STAGE_FAILED", id);
  },

  async recordInteraction(interaction: CandidateInteraction): Promise<void> {
    await appendInteraction(interaction);
  },
};

export type { GetAllCandidatesOptions } from "@/lib/local-db/candidate-db.types";
