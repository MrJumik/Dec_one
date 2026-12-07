import { google } from "googleapis";

import { createAuthenticatedClient, isGoogleAuthError } from "@/lib/integrations/google-calendar/oauth";
import type { GoogleTokenPayload } from "@/lib/integrations/google-calendar/token-crypto";
import type {
  Meeting,
  MeetingParticipant,
  TimeInterval,
} from "@/features/calendar/types/calendar.types";

export class GoogleCalendarAdapterError extends Error {
  constructor(
    message: string,
    readonly code: string = "calendar_api_error",
    readonly status: number = 500
  ) {
    super(message);
  }
}

function statusOf(error: unknown): number | undefined {
  const candidate = error as { code?: number; response?: { status?: number } } | null;
  return candidate?.code ?? candidate?.response?.status;
}

function wrapError(error: unknown, action: string): GoogleCalendarAdapterError {
  const status = statusOf(error);
  if (isGoogleAuthError(error)) {
    return new GoogleCalendarAdapterError(
      `Google Calendar denied ${action}. Reconnect the calendar.`,
      "calendar_access_denied",
      status ?? 403
    );
  }
  return new GoogleCalendarAdapterError(
    `Google Calendar ${action} failed.`,
    "calendar_api_error",
    status ?? 500
  );
}

export interface GoogleEventResult {
  eventId: string;
  meetUrl: string | null;
}

function eventIdFor(meeting: Meeting): string {
  return `dec-one-${meeting.id}`;
}

function eventBody(
  meeting: Meeting,
  participants: readonly MeetingParticipant[],
  eventId: string
) {
  return {
    id: eventId,
    summary: "December One interview",
    location: undefined,
    description: undefined,
    start: { dateTime: meeting.startsAt, timeZone: meeting.timezone },
    end: { dateTime: meeting.endsAt, timeZone: meeting.timezone },
    status: "confirmed",
    attendees: participants
      .filter((participant) => participant.isActive)
      .map((participant) => ({ email: participant.email, displayName: participant.displayName })),
    conferenceData: {
      createRequest: {
        requestId: meeting.dedupeKey,
        conferenceSolutionKey: { type: "hangoutsMeet" },
      },
    },
    reminders: { useDefault: false },
  };
}

function meetUrlFrom(event: { hangoutLink?: string | null }): string | null {
  return event.hangoutLink?.trim() || null;
}

export async function createGoogleMeetingEvent(input: {
  tokens: GoogleTokenPayload;
  calendarId: string;
  meeting: Meeting;
  participants: readonly MeetingParticipant[];
}): Promise<GoogleEventResult> {
  const calendar = google.calendar({ version: "v3", auth: createAuthenticatedClient(input.tokens) });
  const eventId = eventIdFor(input.meeting);

  try {
    const response = await calendar.events.insert({
      calendarId: input.calendarId,
      conferenceDataVersion: 1,
      requestBody: eventBody(input.meeting, input.participants, eventId),
    });
    return { eventId: response.data.id ?? eventId, meetUrl: meetUrlFrom(response.data) };
  } catch (error) {
    if (statusOf(error) !== 409) throw wrapError(error, "event creation");

    // A retry with the deterministic id may find the event already created.
    const existing = await calendar.events.get({ calendarId: input.calendarId, eventId });
    return { eventId: existing.data.id ?? eventId, meetUrl: meetUrlFrom(existing.data) };
  }
}

export async function updateGoogleMeetingEvent(input: {
  tokens: GoogleTokenPayload;
  calendarId: string;
  meeting: Meeting;
  participants: readonly MeetingParticipant[];
}): Promise<GoogleEventResult> {
  const calendar = google.calendar({ version: "v3", auth: createAuthenticatedClient(input.tokens) });
  const eventId = input.meeting.googleEventId ?? eventIdFor(input.meeting);

  try {
    const response = await calendar.events.update({
      calendarId: input.calendarId,
      eventId,
      conferenceDataVersion: 1,
      requestBody: eventBody(input.meeting, input.participants, eventId),
    });
    return { eventId: response.data.id ?? eventId, meetUrl: meetUrlFrom(response.data) };
  } catch (error) {
    if (statusOf(error) !== 404) throw wrapError(error, "event update");

    return createGoogleMeetingEvent({ ...input, meeting: { ...input.meeting, googleEventId: null } });
  }
}

export async function cancelGoogleMeetingEvent(input: {
  tokens: GoogleTokenPayload;
  calendarId: string;
  eventId: string;
}): Promise<void> {
  const calendar = google.calendar({ version: "v3", auth: createAuthenticatedClient(input.tokens) });

  try {
    await calendar.events.delete({ calendarId: input.calendarId, eventId: input.eventId });
  } catch (error) {
    if (statusOf(error) === 404) return;
    throw wrapError(error, "event cancellation");
  }
}

export async function queryGoogleFreeBusy(input: {
  tokens: GoogleTokenPayload;
  calendarId: string;
  from: string;
  to: string;
}): Promise<TimeInterval[]> {
  const calendar = google.calendar({ version: "v3", auth: createAuthenticatedClient(input.tokens) });

  try {
    const response = await calendar.freebusy.query({
      requestBody: {
        timeMin: input.from,
        timeMax: input.to,
        items: [{ id: input.calendarId }],
      },
    });
    const busy = response.data.calendars?.[input.calendarId]?.busy ?? [];
    return busy
      .filter((item) => Boolean(item.start && item.end))
      .map((item) => ({ start: item.start as string, end: item.end as string }));
  } catch (error) {
    throw wrapError(error, "free/busy lookup");
  }
}
