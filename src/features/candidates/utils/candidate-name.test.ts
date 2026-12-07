import { describe, expect, it } from "vitest";

import type { Candidate } from "@/features/candidates/types/candidate.types";
import {
  ensureCandidateNameFields,
  resolveCandidateNameFields,
  resolveCandidateNameUpdate,
} from "@/features/candidates/utils/candidate-name";

describe("candidate bilingual names", () => {
  it("generates the English name from the Ukrainian name", () => {
    expect(
      resolveCandidateNameFields("Коваленко Олександр Сергійович")
    ).toEqual({
      fullName: "Коваленко Олександр Сергійович",
      fullNameEn: "Kovalenko Oleksandr Serhiiovych",
      fullNameEnSource: "auto",
    });
  });

  it("preserves a manual English name when the Ukrainian name changes", () => {
    const previous = {
      fullName: "Коваленко Олександр",
      fullNameEn: "Oleksandr Kovalenko",
      fullNameEnSource: "manual" as const,
    };

    expect(
      resolveCandidateNameUpdate({ fullName: "Коваленко Андрій" }, previous)
    ).toEqual({
      fullName: "Коваленко Андрій",
      fullNameEn: "Oleksandr Kovalenko",
      fullNameEnSource: "manual",
    });
  });

  it("regenerates an automatic name when the Ukrainian name changes", () => {
    const previous = {
      fullName: "Коваленко Олександр",
      fullNameEn: "Kovalenko Oleksandr",
      fullNameEnSource: "auto" as const,
    };

    expect(
      resolveCandidateNameUpdate({ fullName: "Шевченко Тарас" }, previous)
    ).toEqual({
      fullName: "Шевченко Тарас",
      fullNameEn: "Shevchenko Taras",
      fullNameEnSource: "auto",
    });
  });

  it("marks an explicit English edit as manual and clearing it as auto", () => {
    const previous = {
      fullName: "Коваленко Олександр",
      fullNameEn: "Kovalenko Oleksandr",
      fullNameEnSource: "auto" as const,
    };

    expect(
      resolveCandidateNameUpdate({ fullNameEn: "Alexander Kovalenko" }, previous)
    ).toEqual({
      fullName: "Коваленко Олександр",
      fullNameEn: "Alexander Kovalenko",
      fullNameEnSource: "manual",
    });

    expect(resolveCandidateNameUpdate({ fullNameEn: "" }, previous)).toEqual({
      fullName: "Коваленко Олександр",
      fullNameEn: "Kovalenko Oleksandr",
      fullNameEnSource: "auto",
    });
  });

  it("generates the Ukrainian name when the primary name is entered in English", () => {
    expect(resolveCandidateNameFields("Iryna Bondar")).toEqual({
      fullName: "Ірина Бондар",
      fullNameEn: "Iryna Bondar",
      fullNameEnSource: "auto",
    });
  });

  it("regenerates the Ukrainian name from an English edit when the primary name is Latin", () => {
    const previous = {
      fullName: "Iryna Bondar",
      fullNameEn: "Iryna Bondar",
      fullNameEnSource: "auto" as const,
    };

    expect(resolveCandidateNameUpdate({ fullNameEn: "Maria Bondar" }, previous)).toEqual({
      fullName: "Марія Бондар",
      fullNameEn: "Maria Bondar",
      fullNameEnSource: "auto",
    });
  });

  it("fills legacy records without overwriting them", () => {
    const legacy = {
      id: "legacy-1",
      fullName: "Шевченко Тарас",
    } as Candidate;

    const normalized = ensureCandidateNameFields(legacy);
    expect(normalized.fullNameEn).toBe("Shevchenko Taras");
    expect(normalized.fullNameEnSource).toBe("auto");
    expect(normalized.id).toBe("legacy-1");
  });
});
