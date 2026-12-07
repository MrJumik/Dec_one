import { z } from "zod";

export const meetingParticipantSchema = z
  .object({
    participantKind: z.enum(["internal", "external"]),
    internalUserId: z.string().optional(),
    externalPersonId: z.string().optional(),
    email: z.string().trim().email().max(200),
    displayName: z.string().trim().min(1).max(120),
    role: z.enum(["organizer", "recruiter", "interviewer", "observer", "external"]),
  })
  .superRefine((value, context) => {
    if (value.participantKind === "internal" && !value.internalUserId) {
      context.addIssue({
        code: "custom",
        path: ["internalUserId"],
        message: "Select an internal participant.",
      });
    }
    if (value.participantKind === "external" && !value.email) {
      context.addIssue({
        code: "custom",
        path: ["email"],
        message: "External participant email is required.",
      });
    }
  });

export const createMeetingSchema = z.object({
  candidateId: z.string().min(1).optional(),
  organizerUserId: z.string().min(1).optional(),
  meetingType: z.enum(["initial", "technical", "final", "other"]),
  /** Browser `datetime-local` value; normalized to UTC on the server. */
  startsAt: z.string().min(1),
  durationMinutes: z.number().int().min(5).max(480),
  timezone: z.string().min(1).max(64),
  description: z.string().max(2000).optional(),
  participants: z.array(meetingParticipantSchema).min(1).max(25),
});

export const updateMeetingSchema = z.object({
  organizerUserId: z.string().min(1).optional(),
  meetingType: z.enum(["initial", "technical", "final", "other"]).optional(),
  startsAt: z.string().min(1).optional(),
  durationMinutes: z.number().int().min(5).max(480).optional(),
  timezone: z.string().min(1).max(64).optional(),
  description: z.string().max(2000).optional(),
  participants: z.array(meetingParticipantSchema).min(1).max(25).optional(),
});

export type CreateMeetingRequest = z.infer<typeof createMeetingSchema>;
export type MeetingFormValues = CreateMeetingRequest;
export type UpdateMeetingRequest = z.infer<typeof updateMeetingSchema>;
