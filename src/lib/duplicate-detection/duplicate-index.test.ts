import { describe, expect, it } from "vitest";

import {
  buildDuplicatePhoneIndex,
  filterDuplicateCandidates,
  findLinkedDuplicateCandidateId,
  getDuplicateCandidateIds,
  isDuplicateCandidate,
} from "@/lib/duplicate-detection/duplicate-index";

const records = [
  { id: "c1", phone: "+380 50 111 2233" },
  { id: "c2", phone: "+380501112233" },
  { id: "c3", phone: "+380 67 999 8877" },
  { id: "c4", phone: "+380679998877", duplicateOfCandidateId: "c3" },
];

describe("duplicate-index", () => {
  it("buildDuplicatePhoneIndex groups normalized phones", () => {
    const index = buildDuplicatePhoneIndex(records);
    expect(index.get("380501112233")).toEqual(["c1", "c2"]);
  });

  it("getDuplicateCandidateIds returns shared-phone candidates", () => {
    const ids = getDuplicateCandidateIds(records);
    expect(ids.has("c1")).toBe(true);
    expect(ids.has("c2")).toBe(true);
    expect(ids.has("c3")).toBe(true);
    expect(ids.has("c4")).toBe(true);
  });

  it("isDuplicateCandidate respects duplicateOfCandidateId", () => {
    expect(isDuplicateCandidate(records, "c4")).toBe(true);
    expect(isDuplicateCandidate([{ id: "solo", phone: "1234567890" }], "solo")).toBe(false);
  });

  it("findLinkedDuplicateCandidateId returns linked profile", () => {
    expect(findLinkedDuplicateCandidateId(records, "c1")).toBe("c2");
    expect(findLinkedDuplicateCandidateId(records, "c4")).toBe("c3");
  });

  it("filterDuplicateCandidates keeps only duplicates when enabled", () => {
    const filtered = filterDuplicateCandidates(records, true);
    expect(filtered.map((entry) => entry.id).sort()).toEqual(["c1", "c2", "c3", "c4"]);
    expect(filterDuplicateCandidates(records, false)).toHaveLength(4);
  });
});
