import { describe, expect, it } from "vitest";

import { DEFAULT_AUTOMATION_STATE } from "@/features/candidates/constants/automation.constants";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { CvExtractionResult } from "@/features/candidates/types/cv-import.types";
import { mergeCvFieldsIntoCandidate } from "@/features/candidates/utils/merge-cv-fields-into-candidate";

function candidate(overrides: Partial<Candidate> = {}): Candidate {
  return {
    id: "candidate-1",
    base: "mass",
    fullName: "Existing Candidate",
    fullNameEn: "",
    fullNameEnSource: "auto",
    initials: "EC",
    age: 0,
    phone: "",
    email: "",
    position: "Process Engineer",
    recruiter: "Recruiter",
    stage: "applied",
    risk: "not_risky",
    riskReason: "",
    riskReasons: [],
    city: "",
    district: "",
    availableFrom: "",
    experience: "",
    keywords: ["React"],
    documents: [],
    timeline: [],
    activityTimeline: [],
    interactions: [],
    automation: { ...DEFAULT_AUTOMATION_STATE },
    createdAt: "2026-01-01T00:00:00.000Z",
    avatarColor: "bg-primary",
    ...overrides,
  };
}

function extraction(values: CvExtractionResult["values"]): CvExtractionResult {
  return { values, matched: Object.keys(values), unmatched: [] };
}

describe("mergeCvFieldsIntoCandidate", () => {
  it("appends the description, merges skills and fills missing values", () => {
    const result = mergeCvFieldsIntoCandidate(
      candidate({ notes: "Screening call notes." }),
      extraction({
        notes: "Experienced process engineer.",
        keywords: ["AutoCAD", "React"],
        skills: ["SQL"],
        firstName: "Юрій",
        lastName: "Федик",
        patronymic: "Володимирович",
        age: 32,
        birthDate: "1994-01-01",
        email: "yuriifeduk@gmail.com",
        phone: "380634134492",
        city: "Lviv",
        fullNameEn: "Yurii Fedyk",
        experience: "5 years of process engineering.",
      })
    );

    expect(result.changed).toBe(true);
    expect(result.patch).toMatchObject({
      notes: "Screening call notes.\n\nExperienced process engineer.",
      keywords: ["React", "AutoCAD", "SQL"],
      age: 32,
      birthDate: "1994-01-01",
      email: "yuriifeduk@gmail.com",
      phone: "380634134492",
      city: "Lviv",
      fullNameEn: "Yurii Fedyk",
      fullNameEnSource: "auto",
      experience: "5 years of process engineering.",
    });
    expect(result.patch.fieldValues).toMatchObject({
      skills: ["SQL"],
      firstName: "Юрій",
      lastName: "Федик",
      patronymic: "Володимирович",
    });
  });

  it("does not overwrite values already entered by a recruiter", () => {
    const result = mergeCvFieldsIntoCandidate(
      candidate({
        age: 41,
        email: "old@example.com",
        phone: "380501234567",
        city: "Kyiv",
        fullNameEn: "Old Name",
        experience: "Existing experience",
        fieldValues: { skills: ["Figma"], firstName: "Old" },
      }),
      extraction({
        age: 32,
        email: "new@example.com",
        phone: "380671234567",
        city: "Lviv",
        fullNameEn: "New Name",
        firstName: "New",
        skills: ["React", "Figma"],
        experience: "Parsed experience",
      })
    );

    expect(result.patch.age).toBeUndefined();
    expect(result.patch.email).toBeUndefined();
    expect(result.patch.phone).toBeUndefined();
    expect(result.patch.city).toBeUndefined();
    expect(result.patch.fullNameEn).toBeUndefined();
    expect(result.patch.experience).toBeUndefined();
    expect(result.patch.fieldValues?.firstName).toBe("Old");
    expect(result.patch.fieldValues?.skills).toEqual(["Figma", "React"]);
  });

  it("fills Reserve+ military fields without overwriting existing values", () => {
    const filled = mergeCvFieldsIntoCandidate(
      candidate(),
      extraction({
        taxNumber: "3649202636",
        militaryCategory: "Військовозобов'язаний",
      })
    );

    expect(filled.changed).toBe(true);
    expect(filled.patch.fieldValues).toMatchObject({
      taxNumber: "3649202636",
      militaryCategory: "Військовозобов'язаний",
    });

    const preserved = mergeCvFieldsIntoCandidate(
      candidate({
        fieldValues: {
          taxNumber: "1234567890",
          militaryCategory: "Військовозобов'язаний",
        },
      }),
      extraction({
        taxNumber: "3649202636",
        militaryCategory: "Призовник",
      })
    );

    expect(preserved.changed).toBe(false);
    expect(preserved.patch).toEqual({});
  });

  it("reports no changes when the resume adds nothing", () => {
    const result = mergeCvFieldsIntoCandidate(candidate(), extraction({}));

    expect(result.changed).toBe(false);
    expect(result.patch).toEqual({});
  });
});
