import { describe, expect, it } from "vitest";

import { DuplicateDetectionService } from "@/lib/duplicate-detection/duplicate-detection.service";
import type { CandidateLookupPort } from "@/lib/duplicate-detection/types";

import { phonesMatch } from "@/lib/duplicate-detection/normalize-phone";

const lookup: CandidateLookupPort = {
  findByPhone(phone) {
    if (phonesMatch(phone, "+380501112233")) {
      return {
        id: "existing-1",
        fullName: "Ivan Petrenko",
        phone: "+380501112233",
        email: "ivan@example.com",
        stage: "interview",
        recruiter: "Serhii",
      };
    }
    return null;
  },
  findByEmail(email) {
    if (email === "duplicate@example.com") {
      return {
        id: "existing-2",
        fullName: "Email Match",
        phone: "+380000000000",
        email: "duplicate@example.com",
        stage: "applied",
        recruiter: "Olena",
      };
    }
    return null;
  },
};

describe("DuplicateDetectionService", () => {
  const service = new DuplicateDetectionService(lookup);

  it("requires phone for findDuplicate", () => {
    expect(service.findDuplicate({ phone: "" })).toBeNull();
  });

  it("finds duplicate by normalized phone", () => {
    const match = service.findDuplicate({ phone: "+38 (050) 111-22-33" });
    expect(match?.candidateId).toBe("existing-1");
    expect(match?.matchedBy).toBe("phone");
  });

  it("excludes current candidate during edit", () => {
    const match = service.findDuplicate(
      { phone: "+380501112233" },
      { excludeCandidateId: "existing-1" }
    );
    expect(match).toBeNull();
  });

  it("checks email channel when phone has no match", () => {
    const match = service.findDuplicate({
      phone: "+380999999999",
      email: "duplicate@example.com",
    });
    expect(match?.candidateId).toBe("existing-2");
    expect(match?.matchedBy).toBe("email");
  });
});
