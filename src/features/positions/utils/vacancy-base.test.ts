import { describe, expect, it } from "vitest";

import { resolveVacancyBase, vacancyMatchesBaseFilter } from "./vacancy-base";

const ALL_BASES = ["dec_1", "mass"];

describe("resolveVacancyBase", () => {
  it("uses the base bound to the selected vacancy", () => {
    expect(
      resolveVacancyBase({ baseIds: ["mass"] }, ALL_BASES, "dec_1")
    ).toEqual({ ok: true, baseId: "mass" });
  });

  it("prefers the active base when the vacancy belongs to several bases", () => {
    expect(
      resolveVacancyBase(
        { baseIds: ["dec_1", "mass"] },
        ALL_BASES,
        "mass"
      )
    ).toEqual({ ok: true, baseId: "mass" });
  });

  it("falls back to the active base for an unrestricted vacancy", () => {
    expect(resolveVacancyBase({}, ALL_BASES, "dec_1")).toEqual({
      ok: true,
      baseId: "dec_1",
    });
  });

  it("rejects a vacancy with no accessible base", () => {
    expect(resolveVacancyBase({ baseIds: ["mass"] }, ["dec_1"], "dec_1")).toMatchObject({
      ok: false,
      code: "vacancy_base_unavailable",
    });
  });
});

describe("vacancyMatchesBaseFilter", () => {
  it("shows all vacancies under the All filter", () => {
    expect(vacancyMatchesBaseFilter({ baseIds: ["mass"] }, "all")).toBe(true);
  });

  it("shows unrestricted vacancies in every base", () => {
    expect(vacancyMatchesBaseFilter({}, "dec_1")).toBe(true);
  });

  it("hides vacancies bound to another base", () => {
    expect(vacancyMatchesBaseFilter({ baseIds: ["mass"] }, "dec_1")).toBe(false);
  });
});
