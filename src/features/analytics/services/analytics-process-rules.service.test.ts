import { describe, expect, it } from "vitest";

import { validateRejectionReason } from "@/features/analytics/services/analytics-process-rules.service";

describe("rejection reason process rule", () => {
  it("stays permissive when the rule is disabled", () => {
    expect(
      validateRejectionReason(
        { stage: "rejected" },
        { requireRejectionReason: false }
      )
    ).toBeNull();
  });

  it("requires a reason for rejected candidates when enabled", () => {
    expect(
      validateRejectionReason(
        { stage: "rejected", rejectionReasonId: "  " },
        { requireRejectionReason: true }
      )
    ).toContain("rejection reason is required");
    expect(
      validateRejectionReason(
        { stage: "rejected", rejectionReasonId: "compensation" },
        { requireRejectionReason: true }
      )
    ).toBeNull();
  });

  it("does not affect candidates in other stages", () => {
    expect(
      validateRejectionReason({ stage: "interview" }, { requireRejectionReason: true })
    ).toBeNull();
  });
});
