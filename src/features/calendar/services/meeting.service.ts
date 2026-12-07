import {
  getMeeting,
  insertHistory,
  insertMeeting,
  insertParticipants,
  listHistory,
  listMeetings,
  listParticipants,
  listParticipantsByMeetingIds,
  replaceParticipants,
  updateMeeting,
} from "@/features/calendar/services/calendar-db";
import { DEFAULT_CALENDAR_TIMEZONE } from "@/features/calendar/constants/meeting-config";
import type {
  CalendarActor,
  CalendarQuery,
  Meeting,
  MeetingHistoryEntry,
  MeetingParticipant,
  ParticipantInput,
} from "@/features/calendar/types/calendar.types";
import { buildHistoryEntry, meetingChangeValues } from "@/features/calendar/utils/meeting-history";
import { computeEndsAt, toUtcIso } from "@/features/calendar/utils/meeting-time";

export class MeetingError extends Error {
  constructor(
    message: string,
    readonly code: string = "invalid_meeting"
  ) {
    super(message);
  }
}

function buildParticipants(
  meetingId: string,
  inputs: readonly ParticipantInput[],
  now: string
): MeetingParticipant[] {
  return inputs.map((input) => ({
    id: crypto.randomUUID(),
    meetingId,
    participantKind: input.participantKind,
    internalUserId: input.internalUserId ?? null,
    externalPersonId: input.externalPersonId ?? null,
    email: input.email.trim().toLowerCase(),
    displayName: input.displayName.trim(),
    role: input.role,
    responseStatus: "unknown",
    availabilityStatus: "unverified",
    availabilityCheckedAt: null,
    isActive: true,
    createdAt: now,
    dedupeKey: `participant|${meetingId}|${
      input.participantKind === "internal" ? input.internalUserId ?? "" : input.externalPersonId ?? input.email
    }|${input.role}|${now}|${crypto.randomUUID()}`,
  }));
}

export async function createMeeting(
  input: import("@/features/calendar/types/calendar.types").CreateMeetingInput,
  actor: CalendarActor
): Promise<{ meeting: Meeting; participants: MeetingParticipant[] }> {
  const startsAt = toUtcIso(input.startsAt);
  if (!startsAt) throw new MeetingError("Invalid meeting start time.");

  const now = new Date().toISOString();
  const endsAt = computeEndsAt(startsAt, input.durationMinutes);
  const meeting: Meeting = {
    id: crypto.randomUUID(),
    candidateId: input.candidateId ?? null,
    vacancyId: input.vacancyId ?? null,
    vacancyTitle: input.vacancyTitle ?? null,
    organizerUserId: input.organizerUserId,
    meetingType: input.meetingType,
    status: "planned",
    startsAt,
    endsAt,
    durationMinutes: input.durationMinutes,
    timezone: input.timezone || DEFAULT_CALENDAR_TIMEZONE,
    description: input.description?.trim() || null,
    googleEventId: null,
    googleMeetUrl: null,
    createdByUserId: actor.userId,
    updatedByUserId: actor.userId,
    createdAt: now,
    updatedAt: now,
    confirmedAt: null,
    completedAt: null,
    cancelledAt: null,
    dedupeKey: input.dedupeKey ?? `meeting|${crypto.randomUUID()}`,
  };
  const participants = buildParticipants(meeting.id, input.participants, now);

  await insertMeeting(meeting);
  await insertParticipants(participants);
  await insertHistory([
    buildHistoryEntry({
      meetingId: meeting.id,
      action: "created",
      actor,
      occurredAt: now,
      toValues: {
        startsAt: meeting.startsAt,
        durationMinutes: meeting.durationMinutes,
        meetingType: meeting.meetingType,
        candidateId: meeting.candidateId,
      },
    }),
  ]);

  return { meeting, participants };
}

export interface RescheduleMeetingPatch {
  startsAt?: string;
  durationMinutes?: number;
  timezone?: string;
  meetingType?: Meeting["meetingType"];
  description?: string;
  organizerUserId?: string;
}

export async function rescheduleMeeting(
  id: string,
  patch: RescheduleMeetingPatch,
  actor: CalendarActor
): Promise<Meeting> {
  const previous = await getMeeting(id);
  if (!previous) throw new MeetingError("Meeting not found.", "not_found");
  if (previous.status === "cancelled") throw new MeetingError("Cancelled meetings cannot be moved.");

  const startsAt = patch.startsAt ? toUtcIso(patch.startsAt) : previous.startsAt;
  if (!startsAt) throw new MeetingError("Invalid meeting start time.");
  const durationMinutes = patch.durationMinutes ?? previous.durationMinutes;

  const next: Meeting = {
    ...previous,
    startsAt,
    endsAt: computeEndsAt(startsAt, durationMinutes),
    durationMinutes,
    timezone: patch.timezone ?? previous.timezone,
    meetingType: patch.meetingType ?? previous.meetingType,
    description: patch.description !== undefined ? patch.description.trim() || null : previous.description,
    organizerUserId: patch.organizerUserId ?? previous.organizerUserId,
    updatedByUserId: actor.userId,
    updatedAt: new Date().toISOString(),
  };
  const { fromValues, toValues } = meetingChangeValues(previous, next);

  await updateMeeting(next);
  await insertHistory([
    buildHistoryEntry({
      meetingId: id,
      action: "rescheduled",
      actor,
      fromValues,
      toValues,
      occurredAt: next.updatedAt,
    }),
  ]);
  return next;
}

export async function changeMeetingParticipants(
  id: string,
  inputs: readonly ParticipantInput[],
  actor: CalendarActor
): Promise<MeetingParticipant[]> {
  const meeting = await getMeeting(id);
  if (!meeting) throw new MeetingError("Meeting not found.", "not_found");
  if (meeting.status === "cancelled") throw new MeetingError("Cancelled meetings cannot be edited.");

  const now = new Date().toISOString();
  const participants = buildParticipants(id, inputs, now);
  await replaceParticipants(id, participants);
  await insertHistory([
    buildHistoryEntry({
      meetingId: id,
      action: "participants_changed",
      actor,
      occurredAt: now,
      toValues: { participants: participants.map((item) => item.email) },
    }),
  ]);
  return participants;
}

export async function setMeetingStatus(
  id: string,
  status: "confirmed" | "completed" | "cancelled",
  actor: CalendarActor
): Promise<Meeting> {
  const previous = await getMeeting(id);
  if (!previous) throw new MeetingError("Meeting not found.", "not_found");

  const now = new Date().toISOString();
  const next: Meeting = {
    ...previous,
    status,
    confirmedAt: status === "confirmed" ? now : previous.confirmedAt,
    completedAt: status === "completed" ? now : previous.completedAt,
    cancelledAt: status === "cancelled" ? now : previous.cancelledAt,
    updatedByUserId: actor.userId,
    updatedAt: now,
  };

  await updateMeeting(next);
  await insertHistory([
    buildHistoryEntry({
      meetingId: id,
      action: status,
      actor,
      occurredAt: now,
      fromValues: { status: previous.status },
      toValues: { status },
    }),
  ]);
  return next;
}

export async function getMeetingDetails(
  id: string
): Promise<{
  meeting: Meeting;
  participants: MeetingParticipant[];
  history: MeetingHistoryEntry[];
} | null> {
  const meeting = await getMeeting(id);
  if (!meeting) return null;

  const [participants, history] = await Promise.all([listParticipants(id), listHistory(id)]);
  return { meeting, participants, history };
}

export async function listCalendarMeetings(
  query: CalendarQuery
): Promise<{ meetings: Meeting[]; participantsByMeeting: Record<string, MeetingParticipant[]> }> {
  const meetings = await listMeetings(query);
  const grouped = await listParticipantsByMeetingIds(meetings.map((meeting) => meeting.id));
  const participantsByMeeting: Record<string, MeetingParticipant[]> = {};
  for (const [meetingId, participants] of grouped) participantsByMeeting[meetingId] = participants;

  return { meetings, participantsByMeeting };
}
