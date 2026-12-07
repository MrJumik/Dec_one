export const ONBOARDING_EMPLOYMENT_TYPES = ["office", "onTime"] as const;
export type OnboardingEmploymentType = (typeof ONBOARDING_EMPLOYMENT_TYPES)[number];

export const ONBOARDING_BOOKING_TYPES = ["none", "standard", "withViolation"] as const;
export type OnboardingBookingType = (typeof ONBOARDING_BOOKING_TYPES)[number];

export const ONBOARDING_YES_NO_OPTIONS = ["yes", "no"] as const;
export type OnboardingYesNo = (typeof ONBOARDING_YES_NO_OPTIONS)[number];

export interface OnboardingFormValues {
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
  employmentType: OnboardingEmploymentType;
  booking: OnboardingBookingType;
  leaveWithoutPay: OnboardingYesNo;
  securityJiraLink: string;
}

export type OnboardingFormFieldKey = keyof OnboardingFormValues;

export function isOnboardingEmploymentType(value: string): value is OnboardingEmploymentType {
  return ONBOARDING_EMPLOYMENT_TYPES.some((option) => option === value);
}

export function isOnboardingBookingType(value: string): value is OnboardingBookingType {
  return ONBOARDING_BOOKING_TYPES.some((option) => option === value);
}

export function isOnboardingYesNo(value: string): value is OnboardingYesNo {
  return ONBOARDING_YES_NO_OPTIONS.some((option) => option === value);
}
