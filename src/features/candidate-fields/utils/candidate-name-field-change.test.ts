import { describe, expect, it } from "vitest";

import { applyCandidateNameFieldChange } from "@/features/candidate-fields/utils/candidate-name-field-change";

describe("candidate name field change", () => {
  it("normalizes create-form name parts as they are typed", () => {
    const afterFirstName = applyCandidateNameFieldChange(
      {},
      "firstName",
      "олександр",
      { normalizeNameParts: true }
    );
    const afterLastName = applyCandidateNameFieldChange(
      afterFirstName,
      "lastName",
      "КОВАЛЕНКО",
      { normalizeNameParts: true }
    );

    const values = { ...afterFirstName, ...afterLastName };

    expect(values.firstName).toBe("Олександр");
    expect(values.lastName).toBe("Коваленко");
    expect(values.fullName).toBe("Олександр Коваленко");
  });

  it("clears generated name fields when the last name part is removed", () => {
    const result = applyCandidateNameFieldChange(
      { firstName: "Олена", lastName: "Бондар", fullNameEn: "Olena Bondar" },
      "lastName",
      "",
      { normalizeNameParts: true }
    );

    expect(result.lastName).toBe("");
    expect(result.fullName).toBe("Олена");
  });

  it("keeps profile edits untouched unless normalization is requested", () => {
    const result = applyCandidateNameFieldChange({}, "firstName", "олександр");

    expect(result.firstName).toBe("олександр");
  });
});
