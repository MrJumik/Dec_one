import { describe, expect, it } from "vitest";

import {
  buildXRayQueries,
  formatXRaySearchTerm,
} from "@/features/xray/utils/query-builder";
import type { XRaySearchFilters } from "@/features/xray/types/xray.types";
import { canSubmitXRaySearch } from "@/features/xray/utils/validate";

function candidateFilters(
  overrides: Partial<XRaySearchFilters> = {}
): XRaySearchFilters {
  return {
    name: "Test Technician",
    skills: [],
    mandatorySkills: ["SMD"],
    optionalSkills: [],
    exactMandatorySkills: true,
    exactOptionalSkills: true,
    locations: ["Київ"],
    sources: ["work-ua"],
    mode: "candidates",
    excludeKeywords: [],
    ...overrides,
  };
}

describe("X-Ray query builder", () => {
  it("quotes terms only when exact match is enabled", () => {
    expect(formatXRaySearchTerm("SMD", false)).toBe("SMD");
    expect(formatXRaySearchTerm("SMD", true)).toBe('"SMD"');
    expect(formatXRaySearchTerm(' "SMD soldering" ', true)).toBe(
      '"SMD soldering"'
    );
    expect(formatXRaySearchTerm('SMD "rework"', false)).toBe("SMD rework");
  });

  it("ignores the search name when building candidate queries", () => {
    const first = buildXRayQueries(
      candidateFilters({ name: "Alpha Engineer" })
    );
    const second = buildXRayQueries(
      candidateFilters({ name: "Beta Technician" })
    );

    expect(first).toEqual(second);
    expect(
      first.every(
        (item) =>
          !item.query.includes("Alpha") && !item.query.includes("Beta")
      )
    ).toBe(true);
  });

  it("ignores the search name in hidden legacy modes", () => {
    const queries = buildXRayQueries(
      candidateFilters({
        name: "Acme Talent",
        mode: "companies",
        sources: ["linkedin"],
        skills: ["PCB"],
      }),
      "companies"
    );

    expect(queries).toHaveLength(1);
    expect(queries[0]?.query).toContain("PCB");
    expect(queries[0]?.query).not.toContain("Acme");
  });

  it("supports every exact-match variant", () => {
    const exactOff = buildXRayQueries(
      candidateFilters({
        optionalSkills: ["пайка"],
        exactMandatorySkills: false,
        exactOptionalSkills: false,
      })
    ).map((item) => item.query);
    expect(exactOff).toContain('site:work.ua/resumes/ SMD Київ');
    expect(exactOff).toContain(
      'site:work.ua/resumes/ SMD пайка Київ'
    );

    const exactMust = buildXRayQueries(
      candidateFilters({
        optionalSkills: ["пайка"],
        exactMandatorySkills: true,
        exactOptionalSkills: false,
      })
    ).map((item) => item.query);
    expect(exactMust).toContain('site:work.ua/resumes/ "SMD" Київ');
    expect(exactMust).toContain(
      'site:work.ua/resumes/ "SMD" пайка Київ'
    );

    const exactOptional = buildXRayQueries(
      candidateFilters({
        optionalSkills: ["пайка"],
        exactMandatorySkills: false,
        exactOptionalSkills: true,
      })
    ).map((item) => item.query);
    expect(exactOptional).toContain('site:work.ua/resumes/ SMD Київ');
    expect(exactOptional).toContain(
      'site:work.ua/resumes/ SMD "пайка" Київ'
    );

    const exactBoth = buildXRayQueries(
      candidateFilters({
        optionalSkills: ["пайка"],
        exactMandatorySkills: true,
        exactOptionalSkills: true,
      })
    ).map((item) => item.query);
    expect(exactBoth).toContain('site:work.ua/resumes/ "SMD" Київ');
    expect(exactBoth).toContain(
      'site:work.ua/resumes/ "SMD" "пайка" Київ'
    );
  });

  it("uses the expected Work.ua query for a single mandatory skill", () => {
    expect(buildXRayQueries(candidateFilters())[0]?.query).toBe(
      'site:work.ua/resumes/ "SMD" Київ'
    );
  });

  it("uses LinkedIn profile URLs only", () => {
    const queries = buildXRayQueries(
      candidateFilters({
        sources: ["linkedin"],
        mandatorySkills: ["Hardware Engineer"],
      })
    );
    expect(queries.map((item) => item.query)).toEqual([
      'site:linkedin.com/in/ "Hardware Engineer" Київ',
    ]);
  });

  it("ANDs two mandatory skills", () => {
    expect(
      buildXRayQueries(
        candidateFilters({ mandatorySkills: ["SMD", "пайка"] })
      )[0]?.query
    ).toBe('site:work.ua/resumes/ "SMD" "пайка" Київ');
  });

  it("adds an optional skill as a second query", () => {
    const queries = buildXRayQueries(
      candidateFilters({ optionalSkills: ["пайка"] })
    ).map((item) => item.query);
    expect(queries).toContain('site:work.ua/resumes/ "SMD" Київ');
    expect(queries).toContain(
      'site:work.ua/resumes/ "SMD" "пайка" Київ'
    );
  });

  it("does not generate queries without sources", () => {
    const filters = candidateFilters({ sources: [] });
    expect(buildXRayQueries(filters)).toEqual([]);
    expect(
      canSubmitXRaySearch({
        name: filters.name,
        skills: filters.skills,
        mandatorySkills: filters.mandatorySkills,
        optionalSkills: filters.optionalSkills,
        locations: filters.locations,
        sources: filters.sources,
      })
    ).toBe(false);
  });

  it("only generates queries for selected platforms", () => {
    const queries = buildXRayQueries(candidateFilters({ sources: ["linkedin"] }));
    expect(queries.length).toBeGreaterThanOrEqual(1);
    expect(queries.every((item) => item.sourceId === "linkedin")).toBe(true);
  });

  it("includes source-specific operators", () => {
    const query = buildXRayQueries(
      candidateFilters({ sources: ["github"] })
    )[0]?.query;
    expect(query).toContain("site:github.com");
    expect(query).toContain("-inurl:/issues");
  });

  it("adds a synonym discovery query for known skills", () => {
    const queries = buildXRayQueries(candidateFilters());
    expect(queries.length).toBeGreaterThanOrEqual(2);
    expect(
      queries.some((item) => item.query.includes("OR") && item.query.includes("SMD"))
    ).toBe(true);
  });

  it("adds exclude keywords to every query", () => {
    const queries = buildXRayQueries(
      candidateFilters({ excludeKeywords: ["recruiter", "course"] })
    );
    expect(queries.length).toBeGreaterThan(0);
    expect(queries.every((item) => item.query.includes('-"recruiter"'))).toBe(true);
    expect(queries.every((item) => item.query.includes('-"course"'))).toBe(true);
  });
});
