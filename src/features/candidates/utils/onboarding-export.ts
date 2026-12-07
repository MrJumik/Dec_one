import { downloadMockFile } from "@/lib/utils/download-mock-file";
import type {
  OnboardingBookingType,
  OnboardingEmploymentType,
  OnboardingFormFieldKey,
  OnboardingFormValues,
  OnboardingYesNo,
} from "@/features/candidates/types/onboarding-form.types";

export interface OnboardingFieldLabels {
  fullName: string;
  registrationDate: string;
  registrationTime: string;
  location: string;
  department: string;
  team: string;
  position: string;
  manager: string;
  vt: string;
  email: string;
  phone: string;
  accessPass: string;
  recruiter: string;
  employmentType: string;
  booking: string;
  leaveWithoutPay: string;
  securityJiraLink: string;
}

export interface OnboardingOptionLabels {
  employmentType: Record<OnboardingEmploymentType, string>;
  booking: Record<OnboardingBookingType, string>;
  leaveWithoutPay: Record<OnboardingYesNo, string>;
}

export interface OnboardingExportField {
  number: number;
  key: OnboardingFormFieldKey;
  label: string;
  value: string;
}

export interface OnboardingExportPayload {
  source: string;
  candidateId: string;
  generatedAt: string;
  fields: OnboardingExportField[];
}

interface FieldDefinition {
  number: number;
  key: OnboardingFormFieldKey;
}

const FIELD_DEFINITIONS = [
  { number: 1, key: "fullName" },
  { number: 2, key: "phone" },
  { number: 3, key: "email" },
  { number: 4, key: "registrationDate" },
  { number: 5, key: "registrationTime" },
  { number: 6, key: "location" },
  { number: 7, key: "department" },
  { number: 8, key: "team" },
  { number: 9, key: "position" },
  { number: 10, key: "manager" },
  { number: 11, key: "vt" },
  { number: 12, key: "accessPass" },
  { number: 13, key: "recruiter" },
  { number: 14, key: "employmentType" },
  { number: 15, key: "booking" },
  { number: 16, key: "leaveWithoutPay" },
  { number: 17, key: "securityJiraLink" },
] as const satisfies ReadonlyArray<FieldDefinition>;

function resolveFieldValue(
  values: OnboardingFormValues,
  key: OnboardingFormFieldKey,
  optionLabels: OnboardingOptionLabels
): string {
  switch (key) {
    case "employmentType":
      return optionLabels.employmentType[values.employmentType];
    case "booking":
      return optionLabels.booking[values.booking];
    case "leaveWithoutPay":
      return optionLabels.leaveWithoutPay[values.leaveWithoutPay];
    default:
      return values[key].trim();
  }
}

export function buildOnboardingExportPayload(
  values: OnboardingFormValues,
  labels: OnboardingFieldLabels,
  optionLabels: OnboardingOptionLabels,
  candidateId: string,
  generatedAt: string = new Date().toISOString()
): OnboardingExportPayload {
  return {
    source: "December One Recruitment CRM",
    candidateId,
    generatedAt,
    fields: FIELD_DEFINITIONS.map(({ number, key }) => ({
      number,
      key,
      label: labels[key],
      value: resolveFieldValue(values, key, optionLabels),
    })),
  };
}

export function downloadOnboardingFile(payload: OnboardingExportPayload): void {
  const fileName = `onboarding-${payload.candidateId}.json`;
  const content = `${JSON.stringify(payload, null, 2)}\n`;

  downloadMockFile(fileName, content, "application/json;charset=utf-8");
}
