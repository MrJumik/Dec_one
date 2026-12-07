import {
  cancelGoogleMeetingEvent,
  createGoogleMeetingEvent,
  GoogleCalendarAdapterError,
  updateGoogleMeetingEvent,
  type GoogleEventResult,
} from "@/lib/integrations/google-calendar/adapter";
import {
  getActiveGoogleTokens,
  markGoogleConnectionAdapterFailure,
} from "@/features/calendar/services/google-connection.service";
import {
  getMeeting,
  getSyncOperationByIdempotencyKey,
  insertHistory,
  insertSyncOperation,
  listParticipants,
  updateMeeting,
  updateSyncOperation,
} from "@/features/calendar/services/calendar-db";
import { buildHistoryEntry } from "@/features/calendar/utils/meeting-history";
import type {
  CalendarActor,
  CalendarHistoryAction,
  CalendarSyncOperation,
  CalendarSyncOperationType,
  CalendarSyncStatus,
} from "@/features/calendar/types/calendar.types";

export interface CalendarSyncResult {
  status: CalendarSyncStatus;
  event?: GoogleEventResult;
  reason?: string;
}

function historyAction(type: CalendarSyncOperationType): CalendarHistoryAction {
  if (type === "create") return "sync_created";
  if (type === "update") return "sync_updated";
  return "sync_cancelled";
}

function operationVersion(meeting: {
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
}, type: CalendarSyncOperationType): string {
  if (type === "create") return meeting.createdAt;
  if (type === "cancel") return meeting.cancelledAt ?? meeting.updatedAt;
  return meeting.updatedAt;
}

/** ATS -> Google only. Never imports private Google event data back into the ATS. */
export async function syncMeetingToGoogle(input: {
  meetingId: string;
  operationType: CalendarSyncOperationType;
  actor: CalendarActor;
}): Promise<CalendarSyncResult> {
  const meeting = await getMeeting(input.meetingId);
  if (!meeting) return { status: "skipped", reason: "meeting_not_found" };

  const idempotencyKey = [
    "calendar-sync",
    meeting.id,
    input.operationType,
    operationVersion(meeting, input.operationType),
  ].join("|");
  const existing = await getSyncOperationByIdempotencyKey(idempotencyKey);
  if (existing?.status === "synced") {
    return { status: "synced" };
  }

  const operation: CalendarSyncOperation = existing ?? {
    id: crypto.randomUUID(),
    meetingId: meeting.id,
    operationType: input.operationType,
    idempotencyKey,
    providerEventId: meeting.googleEventId,
    status: "pending",
    attempts: 0,
    lastError: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await insertSyncOperation(operation);

  let connection;
  try {
    connection = await getActiveGoogleTokens({
      ownerKind: "internal",
      ownerUserId: meeting.organizerUserId,
    });
  } catch {
    await updateSyncOperation(idempotencyKey, {
      status: "skipped",
      attempts: (existing?.attempts ?? 0) + 1,
      lastError: "Google Calendar is not connected for the organizer.",
    });
    return { status: "skipped", reason: "calendar_not_connected" };
  }

  if (input.operationType === "cancel" && !meeting.googleEventId) {
    await updateSyncOperation(idempotencyKey, {
      status: "skipped",
      attempts: (existing?.attempts ?? 0) + 1,
      lastError: "Meeting has no Google event to cancel.",
    });
    return { status: "skipped", reason: "google_event_missing" };
  }

  try {
    const participants = await listParticipants(meeting.id);
    let event: GoogleEventResult | undefined;

    if (input.operationType === "cancel") {
      await cancelGoogleMeetingEvent({
        tokens: connection.tokens,
        calendarId: connection.connection.calendarId,
        eventId: meeting.googleEventId as string,
      });
    } else if (input.operationType === "create") {
      event = await createGoogleMeetingEvent({
        tokens: connection.tokens,
        calendarId: connection.connection.calendarId,
        meeting,
        participants,
      });
    } else {
      event = await updateGoogleMeetingEvent({
        tokens: connection.tokens,
        calendarId: connection.connection.calendarId,
        meeting,
        participants,
      });
    }

    await updateSyncOperation(idempotencyKey, {
      status: "synced",
      providerEventId: event?.eventId ?? meeting.googleEventId,
      attempts: (existing?.attempts ?? 0) + 1,
      lastError: null,
    });

    if (event) {
      const current = await getMeeting(meeting.id);
      if (
        current &&
        (current.googleEventId !== event.eventId || current.googleMeetUrl !== event.meetUrl)
      ) {
        await updateMeeting({
          ...current,
          googleEventId: event.eventId,
          googleMeetUrl: event.meetUrl,
        });
      }
    }

    await insertHistory([
      buildHistoryEntry({
        meetingId: meeting.id,
        action: historyAction(input.operationType),
        actor: input.actor,
        occurredAt: new Date().toISOString(),
        toValues: {
          providerEventId: event?.eventId ?? meeting.googleEventId,
          direction: "ats_to_google",
        },
      }),
    ]);

    return { status: "synced", event };
  } catch (error) {
    if (error instanceof GoogleCalendarAdapterError) {
      await markGoogleConnectionAdapterFailure(connection.connection.id, error);
    }
    await updateSyncOperation(idempotencyKey, {
      status: "failed",
      attempts: (existing?.attempts ?? 0) + 1,
      lastError: error instanceof Error ? error.message.slice(0, 500) : "Google sync failed.",
    });
    await insertHistory([
      buildHistoryEntry({
        meetingId: meeting.id,
        action: "sync_failed",
        actor: input.actor,
        occurredAt: new Date().toISOString(),
        toValues: { operationType: input.operationType, direction: "ats_to_google" },
        error: { message: error instanceof Error ? error.message.slice(0, 500) : "Unknown error" },
      }),
    ]);
    throw error;
  }
}

export async function runCalendarSync(input: {
  meetingId: string;
  operationType: CalendarSyncOperationType;
  actor: CalendarActor;
}): Promise<void> {
  try {
    await syncMeetingToGoogle(input);
  } catch (error) {
    console.error("[Calendar] ATS -> Google sync failed:", error);
  }
}
