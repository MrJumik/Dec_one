import { describe, expect, it } from "vitest";

import { validateCandidateCreate } from "@/lib/duplicate-detection/candidate-create.service";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { CandidateLookupPort } from "@/lib/duplicate-detection/types";

const baseCandidate = {
  id: "new-1",
  fullName: "New Person",
  phone: "+380501112233",
  email: "new@example.com",
} as Candidate;

const lookup: CandidateLookupPort = {
  findByPhone() {
    return {
      id: "existing-1",
      fullName: "Existing Person",
      phone: "+380501112233",
      email: "existing@example.com",
      stage: "interview",
      recruiter: "Serhii",
    };
  },
};

describe("validateCandidateCreate", () => {
  it("blocks create when duplicate exists", () => {
    const result = validateCandidateCreate(baseCandidate, lookup);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.duplicate.candidateId).toBe("existing-1");
    }
  });

  it("allows create when allowDuplicate is true and links profile", () => {
    const result = validateCandidateCreate(baseCandidate, lookup, { allowDuplicate: true });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.candidate.duplicateOfCandidateId).toBe("existing-1");
    }
  });
});
