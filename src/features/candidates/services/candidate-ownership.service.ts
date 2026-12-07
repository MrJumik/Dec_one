import type { User } from "@/features/auth/types/auth.types";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { CandidateOwner } from "@/features/candidates/types/candidate-import.types";
import {
  decodeCandidateNotes,
  encodeCandidateNotes,
} from "@/lib/candidates/candidate-import-meta";
import { buildAssignedActivityEvent } from "@/features/candidates/utils/activity-timeline-events";
import { updateCandidateRecord } from "@/features/candidates/services/candidate.service";
import { useCandidateExtensionsStore } from "@/features/candidates/stores/candidate-extensions.store";
import { useCandidateSeenStore } from "@/features/candidates/stores/candidate-seen.store";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";

export function mapUserToCandidateOwner(user: User): CandidateOwner {
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    role: user.role,
    initials: user.initials,
    avatarColor: user.avatarColor,
    assignedAt: new Date().toISOString(),
  };
}

export function canTakeCandidateIntoWork(candidate: Candidate): boolean {
  return candidate.poolStatus === "new" && !candidate.owner;
}

export function isCandidateInPool(candidate: Candidate): boolean {
  return candidate.poolStatus === "new";
}

export async function takeCandidateIntoWork(
  candidate: Candidate,
  owner: CandidateOwner,
  actor: WorkflowActor,
): Promise<Candidate | undefined> {
  if (!canTakeCandidateIntoWork(candidate)) {
    return undefined;
  }

  const { userNotes, importMeta } = decodeCandidateNotes(candidate.notes);
  const nextMeta = {
    ...(importMeta ?? {
      importedAt: candidate.importedAt ?? new Date().toISOString(),
      createdFrom: candidate.createdFrom ?? "Google Forms",
      questionnaire: candidate.questionnaire ?? {},
      poolStatus: "new" as const,
      owner: null,
    }),
    owner,
    poolStatus: "assigned" as const,
  };

  const activityEvent = buildAssignedActivityEvent(candidate, owner.name);

  useCandidateExtensionsStore.getState().appendActivityTimelineEvent(
    candidate.id,
    activityEvent,
  );

  const updated = await updateCandidateRecord(
    candidate.id,
    {
      recruiter: owner.name,
      owner,
      poolStatus: "assigned",
      notes: encodeCandidateNotes(userNotes, nextMeta),
      importMeta: nextMeta,
    },
    actor,
    candidate,
  );

  if (updated) {
    useCandidateSeenStore.getState().markSeen(candidate.id);
  }

  return updated;
}
