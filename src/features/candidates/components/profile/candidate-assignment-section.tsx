"use client";

import type { Candidate } from "@/features/candidates/types/candidate.types";
import { CandidateAssignedRecruiterSection } from "@/features/candidates/components/profile/candidate-assigned-recruiter-section";

interface CandidateAssignmentSectionProps {
  candidate: Candidate;
  onUpdated?: (candidate: Candidate) => void;
}

function CandidateAssignmentSection({ candidate }: CandidateAssignmentSectionProps) {
  return <CandidateAssignedRecruiterSection candidate={candidate} />;
}

export { CandidateAssignmentSection };
