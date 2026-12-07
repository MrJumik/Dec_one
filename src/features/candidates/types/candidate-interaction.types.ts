import type { CandidateStage } from "@/features/candidates/types/candidate.types";

export type CandidateInteractionType =
  | "candidate_created"
  | "stage_changed"
  | "base_changed"
  | "profile_updated"
  | "comment_added"
  | "comment_updated"
  | "comment_deleted"
  | "resume_uploaded"
  | "keyword_added"
  | "keyword_updated"
  | "keyword_removed";

export interface CandidateInteraction {
  id: string;
  candidateId: string;
  type: CandidateInteractionType;
  actorId: string;
  actorName: string;
  createdAt: string;
  /** Stage recorded at the moment of the interaction. */
  stage: CandidateStage | null;
  fromStage?: CandidateStage | null;
  toStage?: CandidateStage | null;
  /** Stage a comment is attached to; may be a past stage. */
  targetStage?: CandidateStage | null;
  fromBase?: string | null;
  toBase?: string | null;
  details?: string;
  commentId?: string;
  content?: string;
}

export interface AddCandidateCommentInput {
  content: string;
  stage: CandidateStage | null;
  commentId?: string;
}
