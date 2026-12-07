import { describe, expect, it } from "vitest";

import { buildCorporateEmail } from "@/features/candidates/utils/corporate-email";

describe("buildCorporateEmail", () => {
  it("builds given name + surname initial for a Ukrainian name", () => {
    expect(buildCorporateEmail("Роман Малиновський")).toBe("roman.m@dec1rnd.com");
  });

  it("handles a patronymic and a Latin name", () => {
    expect(buildCorporateEmail("Роман Малиновський Петрович")).toBe(
      "roman.m@dec1rnd.com"
    );
    expect(buildCorporateEmail("Roman Malynovskyi")).toBe("roman.m@dec1rnd.com");
  });

  it("returns an empty string when the name is incomplete", () => {
    expect(buildCorporateEmail("Роман")).toBe("");
    expect(buildCorporateEmail("")).toBe("");
  });
});
