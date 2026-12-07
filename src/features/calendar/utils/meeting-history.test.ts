import { describe, expect, it } from "vitest";

import type { Meeting } from "@/features/calendar/types/calendar.types";
import {
  buildHistoryEntry,
  meetingChangeValues,
} from "@/features/calendar/utils/meeting-history";

const meeting: Meeting = {
  id: "m-1",
  candidateId: "c-1",
  vacancyId: "p-1",
  vacancyTitle: "Recruiter",
  organizerUserId: "user-1",
  meetingType: "initial",
  status: "planned",
  startsAt: "2026-01-01T10:00:00.000Z",
  endsAt: "2026-01-01T10:30:00.000Z",
  durationMinutes: 30,
  timezone: "Europe/Kyiv",
  description: "First call",
  googleEventId: null,
  googleMeetUrl: null,
  createdByUserId: "user-1",
  updatedByUserId: "user-1",
  createdAt: "2025-12-31T10:00:00.000Z",
  updatedAt: "2025-12-31T10:00:00.000Z",
  confirmedAt: null,
  completedAt: null,
  cancelledAt: null,
  dedupeKey: "meeting|1",
};

describe("meeting history helpers", () => {
  it("records only changed, meaningful fields", () => {
    const next: Meeting = {
      ...meeting,
      startsAt: "2026-01-01T11:00:00.000Z",
      endsAt: "2026-01-01T11:30:00.000Z",
      status: "confirmed",
    };

    expect(meetingChangeValues(meeting, next)).toEqual({
      fromValues: {
        status: "planned",
        startsAt: "2026-01-01T10:00:00.000Z",
        endsAt: "2026-01-01T10:30:00.000Z",
      },
      toValues: {
        status: "confirmed",
        startsAt: "2026-01-01T11:00:00.000Z",
        endsAt: "2026-01-01T11:30:00.000Z",
      },
    });
  });

  it("keeps the real operator separate from the effective user", () => {
    const occurredAt = "2026-01-01T09:00:00.000Z";
    const entry = buildHistoryEntry({
      meetingId: "m-1",
      action: "rescheduled",
      actor: { userId: "recruiter-1", userName: "Ірина", actorId: "admin-1", actorName: "Admin" },
      occurredAt,
      toValues: { startsAt: "2026-01-01T11:00:00.000Z" },
    });

    expect(entry.actorUserId).toBe("admin-1");
    expect(entry.actorName).toBe("Admin");
    expect(entry.occurredAt).toBe(occurredAt);
    expect(entry.dedupeKey).toContain("rescheduled");

    const withoutImpersonation = buildHistoryEntry({
      meetingId: "m-1",
      action: "rescheduled",
      actor: { userId: "recruiter-1", userName: "Ірина" },
    });
    expect(withoutImpersonation.actorUserId).toBe("recruiter-1");
    expect(withoutImpersonation.actorName).toBe("Ірина");
  });

  it("produces stable dedupe keys for identical retries", () => {
    const input = {
      meetingId: "m-1",
      action: "sync_failed" as const,
      occurredAt: "2026-01-01T09:00:00.000Z",
      error: { code: "UNAUTHENTICATED" },
    };
    expect(buildHistoryEntry(input).dedupeKey).toBe(buildHistoryEntry(input).dedupeKey);
  });
});
