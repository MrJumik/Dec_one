import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { Position } from "@/features/positions/types/position.types";
import type { OnboardingFormValues } from "@/features/candidates/types/onboarding-form.types";
import {
  buildCorporateEmail,
  isCorporateEmail,
} from "@/features/candidates/utils/corporate-email";

export const ONBOARDING_DEFAULT_TIME = "10:00";

function firstNonEmptyString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return "";
}

function resolveSecurityJiraLink(candidate: Candidate): string {
  const customValues = candidate.fieldValues ?? {};

  return firstNonEmptyString(
    candidate.automation?.securityCheck?.jiraKey,
    customValues.securityJiraLink,
    customValues.jiraLink,
    candidate.questionnaire?.["Security Jira link"],
    candidate.questionnaire?.["Jira link"]
  );
}

/**
 * Prefills the onboarding form from the candidate card and assigned vacancy.
 * Fields without a runtime source are intentionally left editable and empty.
 */
function resolveOnboardingEmail(candidate: Candidate): string {
  const existing = firstNonEmptyString(candidate.email);
  if (existing && isCorporateEmail(existing)) {
    return existing;
  }

  return firstNonEmptyString(buildCorporateEmail(candidate.fullName), existing);
}

export function buildOnboardingFormDefaults(
  candidate: Candidate,
  vacancy?: Position
): OnboardingFormValues {
  return {
    fullName: firstNonEmptyString(candidate.fullName),
    registrationDate: "",
    registrationTime: ONBOARDING_DEFAULT_TIME,
    location: firstNonEmptyString(candidate.city, candidate.district),
    department: firstNonEmptyString(vacancy?.department),
    team: "",
    position: firstNonEmptyString(vacancy?.name, candidate.position),
    manager: firstNonEmptyString(vacancy?.hiringManager),
    vt: "",
    email: resolveOnboardingEmail(candidate),
    phone: firstNonEmptyString(candidate.phone),
    accessPass: "",
    recruiter: firstNonEmptyString(candidate.recruiter, vacancy?.recruiter),
    employmentType: "office",
    booking: "none",
    leaveWithoutPay: "no",
    securityJiraLink: resolveSecurityJiraLink(candidate),
  };
}
