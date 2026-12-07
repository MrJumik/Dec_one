import { describe, expect, it } from "vitest";

import type { Candidate } from "@/features/candidates/types/candidate.types";
import {
  getCandidateSearchQueryTokens,
  getCandidateSearchTerms,
  matchesCandidateSearch,
} from "@/features/candidates/utils/candidate-search";

type Searchable = Pick<
  Candidate,
  | "fullName"
  | "fullNameEn"
  | "phone"
  | "email"
  | "position"
  | "recruiter"
  | "referralEmployeeName"
> &
  Partial<Pick<Candidate, "base" | "stage" | "keywords">>;

const candidate: Searchable = {
  fullName: "Коваленко Олександр Сергійович",
  fullNameEn: "Kovalenko Oleksandr Serhiiovych",
  phone: "+380671234567",
  email: "kovalenko@example.com",
  position: "Frontend Developer",
  recruiter: "Марія Шевченко",
  referralEmployeeName: "Олег Синиця",
  base: "mass",
  stage: "created",
  keywords: ["React", "Node.js"],
};

describe("bilingual candidate search", () => {
  it("indexes both full names and individual name parts", () => {
    const terms = getCandidateSearchTerms(candidate);

    expect(terms).toContain("коваленко олександр сергійович");
    expect(terms).toContain("kovalenko oleksandr serhiiovych");
    expect(terms).toContain("коваленко");
    expect(terms).toContain("kovalenko");
    expect(terms).toContain("олександр");
    expect(terms).toContain("oleksandr");
  });

  it("matches Ukrainian and English full names, surnames and partial parts", () => {
    expect(matchesCandidateSearch(candidate, "Коваленко Олександр Сергійович")).toBe(true);
    expect(matchesCandidateSearch(candidate, "Kovalenko Oleksandr Serhiiovych")).toBe(true);
    expect(matchesCandidateSearch(candidate, "коваленко")).toBe(true);
    expect(matchesCandidateSearch(candidate, "KOVALENKO")).toBe(true);
    expect(matchesCandidateSearch(candidate, "Koval")).toBe(true);
    expect(matchesCandidateSearch(candidate, "Олекс")).toBe(true);
    expect(matchesCandidateSearch(candidate, "Serhii")).toBe(true);
  });

  it("matches phone, email, vacancy, recruiter, base, stage and keywords", () => {
    expect(matchesCandidateSearch(candidate, "1234567")).toBe(true);
    expect(matchesCandidateSearch(candidate, "example.com")).toBe(true);
    expect(matchesCandidateSearch(candidate, "Frontend")).toBe(true);
    expect(matchesCandidateSearch(candidate, "Шевченко")).toBe(true);
    expect(matchesCandidateSearch(candidate, "масовий найм")).toBe(true);
    expect(matchesCandidateSearch(candidate, "Створений")).toBe(true);
    expect(matchesCandidateSearch(candidate, "React")).toBe(true);
  });

  it("requires every query token to match somewhere", () => {
    expect(matchesCandidateSearch(candidate, "Kovalenko Oleksandr")).toBe(true);
    expect(matchesCandidateSearch(candidate, "Kovalenko Shevchenko")).toBe(false);
  });

  it("derives the English name when a legacy record has no stored value", () => {
    const legacy: Searchable = { ...candidate, fullNameEn: "" };
    expect(matchesCandidateSearch(legacy, "Kovalenko")).toBe(true);
  });

  it("produces sanitized server-side query tokens", () => {
    expect(getCandidateSearchQueryTokens("  Kovalenko,   Oleksandr%  ")).toEqual([
      "kovalenko",
      "oleksandr",
    ]);
    expect(getCandidateSearchQueryTokens("   ")).toEqual([]);
  });
});
