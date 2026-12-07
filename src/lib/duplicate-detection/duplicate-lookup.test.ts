import { describe, expect, it } from "vitest";

import { toDuplicateLookupRecord } from "@/lib/duplicate-detection/duplicate-lookup";
import type { DuplicateLookupCandidateSource } from "@/lib/duplicate-detection/duplicate-lookup";

const candidate: DuplicateLookupCandidateSource = {
  id: "candidate-1",
  fullName: "Ivan Petrenko",
  phone: "+380501112233",
  email: "ivan@example.com",
  stage: "interview",
  recruiter: "Olena",
  base: "base-b",
  position: "Backend Engineer",
  createdAt: "2026-01-10T10:00:00.000Z",
};

describe("toDuplicateLookupRecord", () => {
  it("keeps stage and position for accessible candidates", () => {
    const record = toDuplicateLookupRecord(candidate, true);

    expect(record).toMatchObject({
      id: "candidate-1",
      fullName: "Ivan Petrenko",
      phone: "+380501112233",
      stage: "interview",
      recruiter: "Olena",
      base: "base-b",
      position: "Backend Engineer",
    });
    expect(record.restricted).toBeUndefined();
  });

  it("returns identity fields only for inaccessible candidates", () => {
    const record = toDuplicateLookupRecord(candidate, false);

    expect(record).toEqual({
      id: "candidate-1",
      fullName: "Ivan Petrenko",
      recruiter: "Olena",
      restricted: true,
    });
    expect(record).not.toHaveProperty("phone");
    expect(record).not.toHaveProperty("email");
    expect(record).not.toHaveProperty("stage");
    expect(record).not.toHaveProperty("position");
    expect(record).not.toHaveProperty("base");
    expect(record).not.toHaveProperty("createdAt");
  });
});
