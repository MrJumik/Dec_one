import { describe, expect, it } from "vitest";

import { createMeetingSchema, updateMeetingSchema } from "@/features/calendar/utils/meeting-validation";

const validParticipant = {
  participantKind: "internal" as const,
  internalUserId: "user-1",
  email: "recruiter@example.com",
  displayName: "Recruiter",
  role: "organizer" as const,
};

describe("meeting validation", () => {
  it("accepts a complete meeting request", () => {
    const result = createMeetingSchema.safeParse({
      candidateId: "candidate-1",
      organizerUserId: "user-1",
      meetingType: "technical",
      startsAt: "2026-01-15T10:00:00.000Z",
      durationMinutes: 45,
      timezone: "Europe/Kyiv",
      description: "Interview",
      participants: [validParticipant],
    });

    expect(result.success).toBe(true);
  });

  it("rejects an internal participant without a user id", () => {
    const result = createMeetingSchema.safeParse({
      meetingType: "initial",
      startsAt: "2026-01-15T10:00:00.000Z",
      durationMinutes: 30,
      timezone: "UTC",
      participants: [{ ...validParticipant, internalUserId: undefined }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects an external participant without a valid email", () => {
    const result = updateMeetingSchema.safeParse({
      participants: [
        {
          participantKind: "external",
          email: "not-an-email",
          displayName: "Guest",
          role: "external",
        },
      ],
    });

    expect(result.success).toBe(false);
  });
});
