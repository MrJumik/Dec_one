import { describe, expect, it } from "vitest";

import type { OnboardingFormValues } from "@/features/candidates/types/onboarding-form.types";
import {
  buildOnboardingExportPayload,
  type OnboardingFieldLabels,
  type OnboardingOptionLabels,
} from "@/features/candidates/utils/onboarding-export";

const labels: OnboardingFieldLabels = {
  fullName: "Повне ПІБ",
  registrationDate: "Дата оформлення",
  registrationTime: "Час оформлення",
  location: "Локація",
  department: "Департамент",
  team: "Команда",
  position: "Позиція",
  manager: "Менеджер",
  vt: "ВТ",
  email: "E-mail",
  phone: "Phone",
  accessPass: "Access pass",
  recruiter: "Recruiter",
  employmentType: "Оформлення",
  booking: "Бронювання",
  leaveWithoutPay: "Відпустка без збереження",
  securityJiraLink: "Security",
};

const optionLabels: OnboardingOptionLabels = {
  employmentType: { office: "Офіс", onTime: "Вчасно" },
  booking: { none: "Без", standard: "Стандартне", withViolation: "з Порушенням" },
  leaveWithoutPay: { yes: "Так", no: "Ні" },
};

function createValues(overrides: Partial<OnboardingFormValues> = {}): OnboardingFormValues {
  return {
    fullName: "Іван Іваненко",
    registrationDate: "2026-12-15",
    registrationTime: "10:00",
    location: "Київ",
    department: "Engineering",
    team: "Platform",
    position: "Frontend Engineer",
    manager: "Олег Петренко",
    vt: "ВТ",
    email: "ivan@example.com",
    phone: "+380991112233",
    accessPass: "A-1",
    recruiter: "Марія Коваленко",
    employmentType: "onTime",
    booking: "withViolation",
    leaveWithoutPay: "yes",
    securityJiraLink: "SEC-42",
    ...overrides,
  };
}

describe("buildOnboardingExportPayload", () => {
  it("keeps the requested field order and translates select values", () => {
    const payload = buildOnboardingExportPayload(
      createValues(),
      labels,
      optionLabels,
      "candidate-1",
      "2026-12-01T10:00:00.000Z"
    );

    expect(payload.candidateId).toBe("candidate-1");
    expect(payload.generatedAt).toBe("2026-12-01T10:00:00.000Z");
    expect(payload.fields.map((field) => field.number)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
    ]);
    expect(payload.fields.map((field) => field.key)).toEqual([
      "fullName",
      "phone",
      "email",
      "registrationDate",
      "registrationTime",
      "location",
      "department",
      "team",
      "position",
      "manager",
      "vt",
      "accessPass",
      "recruiter",
      "employmentType",
      "booking",
      "leaveWithoutPay",
      "securityJiraLink",
    ]);
    expect(payload.fields.find((field) => field.key === "employmentType")?.value).toBe("Вчасно");
    expect(payload.fields.find((field) => field.key === "booking")?.value).toBe("з Порушенням");
    expect(payload.fields.find((field) => field.key === "leaveWithoutPay")?.value).toBe("Так");
    expect(payload.fields.find((field) => field.key === "securityJiraLink")?.value).toBe("SEC-42");
  });
});
