import { z } from "zod";

import { getSafeAvatarDataUrl, getSafeAvatarUrl } from "@/lib/urls/avatar-url";
import {
  ALLOWED_RESUME_MIME_TYPES,
  decodeResumeDataUrl,
} from "@/lib/urls/resume-data-url";

const bridgeResumeFileSchema = z
  .object({
    fileName: z
      .string()
      .min(1)
      .max(128)
      .refine((value) => !/[\/\\\u0000-\u001f]/.test(value), {
        message: "Resume file name must not contain a path or control characters.",
      }),
    mimeType: z.enum(ALLOWED_RESUME_MIME_TYPES),
    dataUrl: z.string().max(7_200_000),
  })
  .superRefine((file, context) => {
    if (decodeResumeDataUrl(file.dataUrl, file.mimeType) === null) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dataUrl"],
        message: "Resume must be a bounded base64 data URL.",
      });
    }
  });

/**
 * Validation for the bridge candidate payload. A phone is preferred, but a
 * source profile URL is enough to identify a candidate when the phone is not
 * exposed on the source page (LinkedIn is a common example).
 */
export const bridgeCandidateSchema = z.object({
  vacancyId: z.string().min(1),
  fullName: z.string().min(2),
  phone: z.string().optional(),
  email: z.union([z.string().email(), z.literal("")]).optional(),
  age: z.number().int().min(0).max(120).optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  availableFrom: z.string().optional(),
  experience: z.string().optional(),
  keywords: z.array(z.string()).max(100).optional(),
  notes: z.string().optional(),
  resumeUrl: z.string().url().optional(),
  resumeFile: bridgeResumeFileSchema.optional(),
  profileUrl: z.string().url().optional(),
  avatarUrl: z
    .string()
    .url()
    .max(2048)
    .optional()
    .refine((value) => value === undefined || getSafeAvatarUrl(value) !== null, {
      message: "Avatar URL must be a valid http(s) URL.",
      path: ["avatarUrl"],
    }),
  avatarDataUrl: z
    .string()
    .max(3_000_000)
    .optional()
    .refine((value) => value === undefined || getSafeAvatarDataUrl(value) !== null, {
      message: "Avatar image must be a bounded image data URL.",
      path: ["avatarDataUrl"],
    }),
  source: z
    .enum(["work_ua", "linkedin", "djinni", "referral", "telegram", "website", "other"])
    .optional(),
  seniority: z.enum(["junior", "middle", "senior"]).optional(),
  rejectionReasonId: z.string().max(128).optional(),
  base: z.string().optional(),
  stage: z
    .enum([
      "created",
      "applied",
      "interview",
      "hm_interview",
      "security_check",
      "offer",
      "onboarding",
      "hired",
      "rejected",
    ])
    .optional(),
}).refine(
  (value) => {
    const phone = value.phone?.trim() ?? "";
    return phone.length === 0 || phone.length >= 5;
  },
  { message: "Phone number is too short.", path: ["phone"] }
).refine(
  (value) => (value.phone?.trim() ?? "").length > 0 || Boolean(value.profileUrl?.trim()),
  { message: "A phone number or source profile URL is required.", path: ["profileUrl"] }
);

export type BridgeCandidatePayload = z.infer<typeof bridgeCandidateSchema>;
