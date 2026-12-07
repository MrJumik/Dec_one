import { queryGoogleFreeBusy } from "@/lib/integrations/google-calendar/adapter";
import {
  getActiveGoogleTokens,
  markGoogleConnectionAdapterFailure,
} from "@/features/calendar/services/google-connection.service";
import {
  listParticipants,
  updateParticipantAvailability,
} from "@/features/calendar/services/calendar-db";
import { findCommonSlots } from "@/features/calendar/utils/availability";
import type {
  AvailabilityReport,
  AvailabilityStatus,
  MeetingParticipant,
  TimeInterval,
} from "@/features/calendar/types/calendar.types";

function overlaps(window: TimeInterval, intervals: readonly TimeInterval[]): boolean {
  const start = Date.parse(window.start);
  const end = Date.parse(window.end);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false;

  return intervals.some((interval) => {
    const busyStart = Date.parse(interval.start);
    const busyEnd = Date.parse(interval.end);
    return Number.isFinite(busyStart) && Number.isFinite(busyEnd) && busyStart < end && busyEnd > start;
  });
}

function errorStatus(error: unknown): { status: AvailabilityStatus; message: string } {
  const code =
    typeof error === "object" && error !== null ? (error as { code?: string }).code : undefined;
  if (code === "calendar_access_denied") {
    return {
      status: "access_denied",
      message: "Google Calendar access is unavailable. Reconnect to verify availability.",
    };
  }
  return { status: "unverified", message: "Availability could not be verified." };
}

async function checkParticipant(input: {
  participant: MeetingParticipant;
  window: TimeInterval;
}): Promise<AvailabilityReport> {
  const owner =
    input.participant.participantKind === "internal"
      ? {
          ownerKind: "internal" as const,
          ownerUserId: input.participant.internalUserId ?? undefined,
        }
      : {
          ownerKind: "external" as const,
          externalPersonId: input.participant.externalPersonId ?? undefined,
        };

  let connection;
  try {
    connection = await getActiveGoogleTokens(owner);
  } catch (error) {
    const { status, message } = errorStatus(error);
    return { participantId: input.participant.id, status, busy: [], message };
  }

  try {
    const busy = await queryGoogleFreeBusy({
      tokens: connection.tokens,
      calendarId: connection.connection.calendarId,
      from: input.window.start,
      to: input.window.end,
    });
    const status: AvailabilityStatus = overlaps(input.window, busy) ? "busy" : "available";
    const checkedAt = new Date().toISOString();
    await updateParticipantAvailability(input.participant.id, status, checkedAt);
    return { participantId: input.participant.id, status, busy };
  } catch (error) {
    await markGoogleConnectionAdapterFailure(connection.connection.id, error).catch(() => undefined);
    const { status, message } = errorStatus(error);
    return { participantId: input.participant.id, status, busy: [], message };
  }
}

export async function checkMeetingAvailability(input: {
  meetingId: string;
  from: string;
  to: string;
  durationMinutes: number;
}): Promise<{
  reports: AvailabilityReport[];
  commonSlots: ReturnType<typeof findCommonSlots>;
}> {
  const participants = (await listParticipants(input.meetingId)).filter(
    (participant) => participant.isActive
  );
  const window = { start: input.from, end: input.to };

  const reports = await Promise.all(
    participants.map((participant) => checkParticipant({ participant, window }))
  );
  const commonSlots = findCommonSlots({
    window,
    durationMinutes: input.durationMinutes,
    availability: reports,
  });

  return { reports, commonSlots };
}
