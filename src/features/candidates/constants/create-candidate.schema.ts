import { z } from "zod";

type ValidationTranslator = (key: string) => string;

export function createCandidateSchema(t: ValidationTranslator) {
  return z.object({
    base: z.string().min(1),
    fullName: z.string().min(2, t("fullNameRequired")),
    age: z.coerce.number().min(18, t("minAge")).max(70, t("maxAge")),
    phone: z.string().min(10, t("phoneRequired")),
    email: z.string().email(t("emailRequired")),
    position: z.string().min(1, t("positionRequired")),
    recruiter: z.string().min(1, t("recruiterRequired")),
    stage: z.enum([
      "created",
      "applied",
      "interview",
      "hm_interview",
      "security_check",
      "offer",
      "onboarding",
      "hired",
      "rejected",
    ]),
    risk: z.enum(["not_risky", "moderate", "high"]),
    city: z.string().min(1, t("cityRequired")),
    district: z.string().optional(),
    keywords: z.array(z.string()).default([]),
    notes: z.string().optional(),
  });
}

export type CreateCandidateFormValues = z.infer<ReturnType<typeof createCandidateSchema>>;
