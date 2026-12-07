import { describe, expect, it } from "vitest";

import type { Candidate } from "@/features/candidates/types/candidate.types";

import {
  findBridgeCandidateMatch,
  toBridgeExistingCandidate,
} from "@/lib/duplicate-detection/bridge-candidate-lookup";

function candidate(overrides: Partial<Candidate> = {}): Candidate {
  return {
    id: "c-1",
    base: "base-a",
    fullName: "Olena Kovalenko",
    phone: "",
    email: "",
    position: "React Engineer",
    recruiter: "Serhii",
    stage: "applied",
    profileUrl: "https://www.work.ua/resumes/123/",
    createdAt: "2026-11-28T10:00:00.000Z",
    ...overrides,
  } as Candidate;
}

describe("findBridgeCandidateMatch", () => {
  it("matches an exact profile URL even without a phone", () => {
    const match = findBridgeCandidateMatch([candidate()], {
      profileUrl: "https://www.work.ua/resumes/123/",
    });
    expect(match?.matchedBy).toBe("profileUrl");
    expect(match?.candidate.id).toBe("c-1");
  });

  it("matches a normalized phone", () => {
    const match = findBridgeCandidateMatch(
      [candidate({ phone: "+38 (099) 123-45-67" })],
      { phone: "0991234567" }
    );
    expect(match?.matchedBy).toBe("phone");
  });

  it("matches a case-insensitive email", () => {
    const match = findBridgeCandidateMatch(
      [candidate({ email: "Olena@Example.com" })],
      { email: " olena@example.com " }
    );
    expect(match?.matchedBy).toBe("email");
  });

  it("does not match on empty identifiers or short phone fragments", () => {
    expect(findBridgeCandidateMatch([candidate()], {})).toBeNull();
    expect(findBridgeCandidateMatch([candidate({ phone: "123" })], { phone: "123" })).toBeNull();
  });
});

describe("toBridgeExistingCandidate", () => {
  it("keeps recruiter visible but hides pipeline fields without access", () => {
    const result = toBridgeExistingCandidate(
      { candidate: candidate(), matchedBy: "profileUrl" },
      false
    );
    expect(result).toMatchObject({
      id: "c-1",
      recruiter: "Serhii",
      matchedBy: "profileUrl",
      restricted: true,
    });
    expect(result.stage).toBeUndefined();
    expect(result.position).toBeUndefined();
  });
});
