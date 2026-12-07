import { describe, expect, it } from "vitest";

import { DEFAULT_AUTOMATION_STATE } from "@/features/candidates/constants/automation.constants";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { Position } from "@/features/positions/types/position.types";
import { buildOnboardingFormDefaults } from "@/features/candidates/utils/onboarding-form-defaults";

function createCandidate(overrides: Partial<Candidate> = {}): Candidate {
  return {
    id: "candidate-1",
    base: "main",
    fullName: "Іван Іваненко",
    fullNameEn: "Ivan Ivanenko",
    fullNameEnSource: "auto",
    initials: "ІІ",
    age: 30,
    phone: "+380991112233",
    email: "ivan@example.com",
    position: "Legacy Position",
    recruiter: "Марія Коваленко",
    stage: "created",
    risk: "not_risky",
    riskReason: "",
    riskReasons: [],
    city: "Київ",
    district: "",
    availableFrom: "",
    experience: "",
    keywords: [],
    documents: [],
    timeline: [],
    activityTimeline: [],
    interactions: [],
    automation: {
      ...DEFAULT_AUTOMATION_STATE,
      securityCheck: { ...DEFAULT_AUTOMATION_STATE.securityCheck, jiraKey: "SEC-42" },
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    avatarColor: "bg-primary",
    ...overrides,
  };
}

function createVacancy(overrides: Partial<Position> = {}): Position {
  return {
    id: "vacancy-1",
    name: "Frontend Engineer",
    department: "Engineering",
    priority: "high",
    status: "active",
    salaryFrom: 1000,
    salaryTo: 2000,
    currency: "UAH",
    hiringGoal: 1,
    currentHired: 0,
    recruiter: "Vacancy Recruiter",
    hiringManager: "Олег Петренко",
    deadline: "2026-12-31",
    description: "",
    requirements: "",
    ...overrides,
  };
}

describe("buildOnboardingFormDefaults", () => {
  it("prefills editable values from the candidate and assigned vacancy", () => {
    const defaults = buildOnboardingFormDefaults(
      createCandidate({ vacancyId: "vacancy-1" }),
      createVacancy()
    );

    expect(defaults).toEqual(
      expect.objectContaining({
        fullName: "Іван Іваненко",
        registrationDate: "",
        registrationTime: "10:00",
        location: "Київ",
        department: "Engineering",
        team: "",
        position: "Frontend Engineer",
        manager: "Олег Петренко",
        vt: "",
        email: "ivan.i@dec1rnd.com",
        phone: "+380991112233",
        accessPass: "",
        recruiter: "Марія Коваленко",
        employmentType: "office",
        booking: "none",
        leaveWithoutPay: "no",
        securityJiraLink: "SEC-42",
      })
    );
  });

  it("falls back to candidate data and custom Jira links without a vacancy", () => {
    const defaults = buildOnboardingFormDefaults(
      createCandidate({
        recruiter: "",
        fieldValues: { securityJiraLink: "SEC-77" },
        automation: {
          ...DEFAULT_AUTOMATION_STATE,
          securityCheck: { ...DEFAULT_AUTOMATION_STATE.securityCheck },
        },
      })
    );

    expect(defaults.position).toBe("Legacy Position");
    expect(defaults.recruiter).toBe("");
    expect(defaults.securityJiraLink).toBe("SEC-77");
    expect(defaults.department).toBe("");
  });
});
