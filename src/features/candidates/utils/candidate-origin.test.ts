import { describe, expect, it } from "vitest";

import { getCandidateOrigin } from "./candidate-origin";

describe("getCandidateOrigin", () => {
  it("marks bridge/utility candidates", () => {
    expect(getCandidateOrigin({ createdFrom: "bridge_api" })).toEqual({ key: "utility" });
  });

  it("treats candidates without creation metadata as manual", () => {
    expect(getCandidateOrigin({})).toEqual({ key: "manual" });
  });

  it("uses the source id when creation metadata is absent", () => {
    expect(getCandidateOrigin({ sourceId: "linkedin" })).toEqual({ key: "linkedin" });
  });

  it("keeps unknown creation labels as custom values", () => {
    expect(getCandidateOrigin({ createdFrom: "Partner Portal" })).toEqual({
      key: "custom",
      label: "Partner Portal",
    });
  });
});
