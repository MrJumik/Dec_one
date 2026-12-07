import { describe, expect, it } from "vitest";

import {
  candidateToFormValues,
  formValuesToCandidatePatch,
} from "@/features/candidate-fields/utils/candidate-field-mapper";
import { createCandidateFromFormValues } from "@/features/candidates/utils/candidate-helpers";

describe("candidate form value mapping", () => {
  it("normalizes name parts for newly created candidates", () => {
    const patch = formValuesToCandidatePatch({
      firstName: "лорфцв",
      lastName: "дофвдофів",
      fullName: "лорфцв дофвдофів",
    });

    expect(patch.fullName).toBe("Лорфцв Дофвдофів");
    expect(patch.fieldValues?.firstName).toBe("Лорфцв");
    expect(patch.fieldValues?.lastName).toBe("Дофвдофів");
  });

  it("does not rewrite stored name parts when editing an existing candidate", () => {
    const existing = {
      ...createCandidateFromFormValues(
        {
          firstName: "лорфцв",
          lastName: "дофвдофів",
          fullName: "лорфцв дофвдофів",
        },
        []
      ).candidate,
      fullName: "лорфцв дофвдофів",
      fieldValues: { firstName: "лорфцв", lastName: "дофвдофів" },
    };

    const patch = formValuesToCandidatePatch(
      { firstName: "лорфцв", lastName: "дофвдофів", fullName: "лорфцв дофвдофів" },
      existing
    );

    expect(patch.fullName).toBe("лорфцв дофвдофів");
    expect(patch.fieldValues?.firstName).toBe("лорфцв");
    expect(patch.fieldValues?.lastName).toBe("дофвдофів");
  });

  it("round-trips analytics fields through form values", () => {
    const existing = {
      ...createCandidateFromFormValues({ fullName: "Test User" }, []).candidate,
      seniority: "middle" as const,
      source: "linkedin" as const,
      sourceId: "linkedin",
      sourceLabel: undefined,
      rejectionReasonId: "compensation",
      rejectionReasonLabel: "compensation",
      vacancyId: "vac-1",
      departmentId: "eng",
      firstContactAt: "2026-05-01T00:00:00.000Z",
      offerAcceptedAt: "2026-05-20T00:00:00.000Z",
    };

    const values = candidateToFormValues(existing);
    expect(values.seniority).toBe("middle");
    expect(values.sourceId).toBe("linkedin");
    expect(values.rejectionReasonId).toBe("compensation");
    expect(values.vacancyId).toBe("vac-1");
    expect(values.departmentId).toBe("eng");
    expect(values.firstContactAt).toBe("2026-05-01");
    expect(values.offerAcceptedAt).toBe("2026-05-20");

    const patch = formValuesToCandidatePatch(
      {
        ...values,
        seniority: "senior",
        sourceId: "other",
        sourceLabel: "Career fair",
        rejectionReasonId: "no_interest",
        vacancyId: "vac-2",
        departmentId: "rnd",
        firstContactAt: "2026-06-01",
        offerAcceptedAt: "2026-06-15",
      },
      existing
    );

    expect(patch.seniority).toBe("senior");
    expect(patch.sourceId).toBe("other");
    expect(patch.source).toBe("other");
    expect(patch.sourceLabel).toBe("Career fair");
    expect(patch.rejectionReasonId).toBe("no_interest");
    expect(patch.rejectionReasonLabel).toBe("no_interest");
    expect(patch.vacancyId).toBe("vac-2");
    expect(patch.departmentId).toBe("rnd");
    expect(patch.firstContactAt).toBe("2026-06-01T00:00:00.000Z");
    expect(patch.offerAcceptedAt).toBe("2026-06-15T00:00:00.000Z");
    expect(patch.fieldValues?.sourceId).toBeUndefined();
    expect(patch.fieldValues?.rejectionReasonId).toBeUndefined();
  });

  it("preserves referral/source interaction", () => {
    const existing = {
      ...createCandidateFromFormValues({ fullName: "Test User" }, []).candidate,
      source: "linkedin" as const,
      sourceId: "linkedin",
    };

    const referralPatch = formValuesToCandidatePatch(
      {
        ...candidateToFormValues(existing),
        isRecommended: true,
        recommenderFullName: "Jane Doe",
        sourceId: "linkedin",
      },
      existing
    );
    expect(referralPatch.source).toBe("referral");
    expect(referralPatch.sourceId).toBe("referral");
    expect(referralPatch.referralEmployeeName).toBe("Jane Doe");

    const nonReferralPatch = formValuesToCandidatePatch(
      {
        ...candidateToFormValues({
          ...existing,
          source: "referral",
          sourceId: "referral",
          referralEmployeeName: "Jane Doe",
        }),
        isRecommended: false,
        recommenderFullName: "",
        sourceId: "djinni",
      },
      { ...existing, source: "referral", referralEmployeeName: "Jane Doe" }
    );
    expect(nonReferralPatch.source).toBe("djinni");
    expect(nonReferralPatch.sourceId).toBe("djinni");
    expect(nonReferralPatch.referralEmployeeName).toBeUndefined();
  });
});
