import type {
  CalendarActor,
  CalendarHistoryAction,
  Meeting,
  MeetingHistoryEntry,
} from "@/features/calendar/types/calendar.types";

const TRACKED_FIELDS = [
  "candidateId",
  "vacancyId",
  "meetingType",
  "status",
  "organizerUserId",
  "startsAt",
  "endsAt",
  "durationMinutes",
  "timezone",
  "description",
] as const;

export function meetingChangeValues(
  previous: Meeting,
  next: Meeting
): { fromValues: Record<string, unknown>; toValues: Record<string, unknown> } {
  const fromValues: Record<string, unknown> = {};
  const toValues: Record<string, unknown> = {};

  for (const field of TRACKED_FIELDS) {
    if (previous[field] !== next[field]) {
      fromValues[field] = previous[field];
      toValues[field] = next[field];
    }
  }

  return { fromValues, toValues };
}

export function buildHistoryEntry(input: {
  meetingId: string;
  action: CalendarHistoryAction;
  actor?: CalendarActor | null;
  fromValues?: Record<string, unknown>;
  toValues?: Record<string, unknown>;
  error?: Record<string, unknown> | null;
  occurredAt?: string;
}): MeetingHistoryEntry {
  const occurredAt = input.occurredAt ?? new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    meetingId: input.meetingId,
    action: input.action,
    // Preserve the real operator under impersonation; the effective target
    // remains available through `userId` in business events.
    actorUserId: input.actor?.actorId ?? input.actor?.userId ?? null,
    actorName: input.actor?.actorName ?? input.actor?.userName ?? null,
    fromValues: input.fromValues ?? {},
    toValues: input.toValues ?? {},
    error: input.error ?? null,
    occurredAt,
    dedupeKey: [
      input.meetingId,
      input.action,
      occurredAt,
      input.actor?.userId ?? "",
      JSON.stringify(input.toValues ?? {}),
    ].join("|"),
  };
}
