import { z } from "zod";

import {
  ONBOARDING_BOOKING_TYPES,
  ONBOARDING_EMPLOYMENT_TYPES,
  ONBOARDING_YES_NO_OPTIONS,
} from "@/features/candidates/types/onboarding-form.types";

export const onboardingFormSchema = z.object({
  fullName: z.string().trim().min(1),
  registrationDate: z.string().min(1),
  registrationTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Invalid time"),
  location: z.string().trim(),
  department: z.string().trim(),
  team: z.string().trim(),
  position: z.string().trim(),
  manager: z.string().trim(),
  vt: z.string().trim(),
  email: z.union([z.literal(""), z.string().email()]),
  phone: z.string().trim(),
  accessPass: z.string().trim(),
  recruiter: z.string().trim(),
  employmentType: z.enum(ONBOARDING_EMPLOYMENT_TYPES),
  booking: z.enum(ONBOARDING_BOOKING_TYPES),
  leaveWithoutPay: z.enum(ONBOARDING_YES_NO_OPTIONS),
  securityJiraLink: z.string().trim(),
});

export type OnboardingFormSchemaValues = z.infer<typeof onboardingFormSchema>;
