import { beforeEach, describe, expect, it, vi } from "vitest";

import type { XRaySearchFilters } from "@/features/xray/types/xray.types";
import type { XRaySerperHit } from "@/features/xray/utils/serper";

const mocks = vi.hoisted(() => ({
  searchWithSerper: vi.fn(),
}));

vi.mock("@/features/xray/utils/serper", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/xray/utils/serper")>();

  return {
    ...actual,
    searchWithSerper: mocks.searchWithSerper,
  };
});

import { runXRaySearch } from "@/features/xray/utils/search";

function filters(overrides: Partial<XRaySearchFilters> = {}): XRaySearchFilters {
  return {
    name: "Інженер",
    skills: [],
    mandatorySkills: [],
    optionalSkills: [],
    exactMandatorySkills: true,
    exactOptionalSkills: false,
    locations: [],
    sources: ["work-ua"],
    mode: "candidates",
    excludeKeywords: [],
    ...overrides,
  };
}

function hits(page: number, count: number): XRaySerperHit[] {
  return Array.from({ length: count }, (_, index) => ({
    title: `Резюме «Інженер ${page}-${index}», Київ`,
    url: `https://work.ua/resumes/${page}-${index}`,
    snippet: "Інженер з досвідом роботи",
    domain: "work.ua",
    position: index + 1,
  }));
}

describe("X-Ray search expansion", () => {
  beforeEach(() => {
    mocks.searchWithSerper.mockReset();
  });

  it("does not pass the search name to the provider query", async () => {
    mocks.searchWithSerper.mockResolvedValue({ hits: [], page: 1 });

    await runXRaySearch(
      "serper",
      filters({ name: "Унікальний Заголовок", mandatorySkills: ["SMD"] })
    );

    const query = mocks.searchWithSerper.mock.calls[0]?.[0] as string;
    expect(query).toContain("SMD");
    expect(query).not.toContain("Унікальний");
    expect(query).not.toContain("Заголовок");
  });

  it("loads one extra page when a full first page leaves few results", async () => {
    mocks.searchWithSerper
      .mockResolvedValueOnce({ hits: hits(1, 10), page: 1 })
      .mockResolvedValueOnce({ hits: hits(2, 10), page: 2 });

    const result = await runXRaySearch("serper", filters());

    expect(result.resultCount).toBe(20);
    expect(result.sourcePages["work-ua"]).toBe(2);
    expect(mocks.searchWithSerper).toHaveBeenCalledTimes(2);
    expect(mocks.searchWithSerper).toHaveBeenNthCalledWith(
      2,
      expect.any(String),
      2,
      expect.objectContaining({ sourceId: "work-ua" })
    );
  });

  it("does not expand when the first page is not full", async () => {
    mocks.searchWithSerper.mockResolvedValueOnce({ hits: hits(1, 4), page: 1 });

    const result = await runXRaySearch("serper", filters());

    expect(result.resultCount).toBe(4);
    expect(result.sourcePages["work-ua"]).toBe(1);
    expect(mocks.searchWithSerper).toHaveBeenCalledTimes(1);
  });

  it("does not auto-expand pages requested by Load more", async () => {
    mocks.searchWithSerper.mockResolvedValueOnce({ hits: hits(2, 10), page: 2 });

    const result = await runXRaySearch("serper", filters(), { "work-ua": 2 });

    expect(result.resultCount).toBe(10);
    expect(result.sourcePages["work-ua"]).toBe(2);
    expect(mocks.searchWithSerper).toHaveBeenCalledTimes(1);
  });
});
