import {
  canAccessCandidate,
  type CandidateAccessSubject,
} from "@/lib/access-control/candidate-access";
import { resolveServerUser } from "@/lib/auth/server-user-catalog";
import { getCandidate } from "@/lib/local-db/candidate-db";
import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";

import {
  createMeetingVisibilityChecker,
  canManageMeeting,
} from "@/features/calendar/services/calendar-access";
import { runCalendarSync } from "@/features/calendar/services/calendar-sync.service";
import {
  changeMeetingParticipants,
  createMeeting,
  getMeetingDetails,
  MeetingError,
  rescheduleMeeting,
  setMeetingStatus,
} from "@/features/calendar/services/meeting.service";
import {
  getMeeting,
  listExternalPeople,
  upsertExternalPerson,
} from "@/features/calendar/services/calendar-db";
import type {
  CalendarActor,
  ExternalPerson,
  Meeting,
  MeetingParticipant,
  ParticipantInput,
} from "@/features/calendar/types/calendar.types";
import type {
  CreateMeetingRequest,
  UpdateMeetingRequest,
} from "@/features/calendar/utils/meeting-validation";

export class MeetingCommandError extends Error {
  constructor(
    message: string,
    readonly code: string = "invalid_meeting",
    readonly status: number = 400
  ) {
    super(message);
  }
}

function toActor(principal: ServerPrincipal): CalendarActor {
  return {
    userId: principal.userId,
    userName: principal.actorName,
    actorId: principal.actorId,
    actorName: principal.actorName,
  };
}

async function requireCandidateAccess(candidateId: string, principal: ServerPrincipal) {
  const candidate = await getCandidate(candidateId);
  if (!candidate) {
    throw new MeetingCommandError("Candidate not found.", "not_found", 404);
  }

  const allowed = await canAccessCandidate(principal, candidate);
  if (!allowed) {
    throw new MeetingCommandError(
      "You do not have access to this candidate.",
      "forbidden",
      403
    );
  }
  return candidate;
}

async function requireOrganizer(
  principal: ServerPrincipal,
  requestedUserId?: string
): Promise<string> {
  const userId = requestedUserId || principal.userId;
  if (userId !== principal.userId && !principal.permissionSet.has("view_team_calendars")) {
    throw new MeetingCommandError(
      "You cannot schedule a meeting for another user.",
      "forbidden",
      403
    );
  }

  const user = await resolveServerUser({ userId });
  if (!user || user.status !== "active") {
    throw new MeetingCommandError("Organizer is not an active ATS user.", "invalid_meeting");
  }
  return user.id;
}

type ParticipantRequest = CreateMeetingRequest["participants"][number];

async function resolveParticipants(input: {
  principal: ServerPrincipal;
  participants: readonly ParticipantRequest[];
  organizerUserId: string;
  candidateEmail?: string | null;
  candidateName?: string | null;
}): Promise<ParticipantInput[]> {
  const now = new Date().toISOString();
  const resolved: ParticipantInput[] = [];
  const seenEmails = new Set<string>();
  const seenInternal = new Set<string>();
  const knownExternal = await listExternalPeople();
  const externalByEmail = new Map(
    knownExternal.map((person) => [person.email.toLowerCase(), person])
  );

  const upsertExternal = async (
    email: string,
    displayName: string,
    role: ParticipantInput["role"]
  ): Promise<void> => {
    const normalizedEmail = email.trim().toLowerCase();
    if (seenEmails.has(normalizedEmail)) return;
    seenEmails.add(normalizedEmail);

    const existing = externalByEmail.get(normalizedEmail);
    const person: ExternalPerson = existing ?? {
      id: crypto.randomUUID(),
      displayName,
      email: normalizedEmail,
      emailKey: normalizedEmail,
      notes: null,
      createdByUserId: input.principal.actorId,
      createdAt: now,
      updatedAt: now,
    };
    if (!existing) await upsertExternalPerson(person);

    resolved.push({
      participantKind: "external",
      externalPersonId: person.id,
      email: normalizedEmail,
      displayName: existing?.displayName ?? displayName,
      role,
    });
  };

  for (const participant of input.participants) {
    if (participant.participantKind === "internal") {
      if (!participant.internalUserId) {
        throw new MeetingCommandError("Internal participant is not selected.", "invalid_meeting");
      }
      if (seenInternal.has(participant.internalUserId)) continue;
      const user = await resolveServerUser({ userId: participant.internalUserId });
      if (!user || user.status !== "active") {
        throw new MeetingCommandError(
          "Internal participant is not an active ATS user.",
          "invalid_meeting"
        );
      }
      seenInternal.add(user.id);
      seenEmails.add(user.email.toLowerCase());
      resolved.push({
        participantKind: "internal",
        internalUserId: user.id,
        email: user.email,
        displayName: user.fullName,
        role: participant.role,
      });
      continue;
    }

    await upsertExternal(
      participant.email,
      participant.displayName || participant.email.split("@")[0],
      participant.role
    );
  }

  // The organizer is always an internal attendee, even if the form omits it.
  if (!seenInternal.has(input.organizerUserId)) {
    const organizer = await resolveServerUser({ userId: input.organizerUserId });
    if (!organizer || organizer.status !== "active") {
      throw new MeetingCommandError("Organizer is not an active ATS user.", "invalid_meeting");
    }
    seenInternal.add(organizer.id);
    seenEmails.add(organizer.email.toLowerCase());
    resolved.push({
      participantKind: "internal",
      internalUserId: organizer.id,
      email: organizer.email,
      displayName: organizer.fullName,
      role: "organizer",
    });
  }

  // Candidate contact data stays server-side and is bound to the meeting, not
  // supplied by the browser as an arbitrary external address.
  if (input.candidateEmail) {
    await upsertExternal(
      input.candidateEmail,
      input.candidateName || input.candidateEmail.split("@")[0],
      "external"
    );
  }

  return resolved;
}

async function requireMeetingAccess(
  principal: ServerPrincipal,
  meetingId: string
): Promise<{
  meeting: Meeting;
  participants: MeetingParticipant[];
}> {
  const details = await getMeetingDetails(meetingId);
  if (!details) throw new MeetingCommandError("Meeting not found.", "not_found", 404);

  const candidatesById = new Map<string, CandidateAccessSubject>();
  if (details.meeting.candidateId) {
    const candidate = await requireCandidateAccess(details.meeting.candidateId, principal);
    candidatesById.set(candidate.id, candidate);
  }
  const canView = createMeetingVisibilityChecker({
    principal,
    candidateAccess: { canAccess: () => true },
    candidatesById,
  });

  if (!canView(details.meeting, details.participants)) {
    throw new MeetingCommandError("You do not have access to this meeting.", "forbidden", 403);
  }
  if (!canManageMeeting(details.meeting, details.participants, principal)) {
    throw new MeetingCommandError("You cannot manage this meeting.", "forbidden", 403);
  }

  return details;
}

export async function createMeetingForPrincipal(
  input: CreateMeetingRequest,
  principal: ServerPrincipal
): Promise<{ meeting: Meeting; participants: MeetingParticipant[] }> {
  const candidate = input.candidateId
    ? await requireCandidateAccess(input.candidateId, principal)
    : null;
  const organizerUserId = await requireOrganizer(principal, input.organizerUserId);
  const participants = await resolveParticipants({
    principal,
    participants: input.participants,
    organizerUserId,
    candidateEmail: candidate?.email,
    candidateName: candidate?.fullName,
  });

  const result = await createMeeting(
    {
      candidateId: candidate?.id,
      vacancyId: candidate?.vacancyId,
      vacancyTitle: candidate?.position,
      organizerUserId,
      meetingType: input.meetingType,
      startsAt: input.startsAt,
      durationMinutes: input.durationMinutes,
      timezone: input.timezone,
      description: input.description,
      participants,
    },
    toActor(principal)
  );
  await runCalendarSync({
    meetingId: result.meeting.id,
    operationType: "create",
    actor: toActor(principal),
  });
  const synced = await getMeeting(result.meeting.id);
  return synced ? { ...result, meeting: synced } : result;
}

export async function updateMeetingForPrincipal(
  id: string,
  input: UpdateMeetingRequest,
  principal: ServerPrincipal
): Promise<{ meeting: Meeting; participants: MeetingParticipant[] }> {
  const details = await requireMeetingAccess(principal, id);
  const organizerUserId = input.organizerUserId
    ? await requireOrganizer(principal, input.organizerUserId)
    : details.meeting.organizerUserId;

  let participants: MeetingParticipant[] | null = null;
  if (input.participants) {
    const candidate = details.meeting.candidateId
      ? await requireCandidateAccess(details.meeting.candidateId, principal)
      : null;
    const inputs = await resolveParticipants({
      principal,
      participants: input.participants,
      organizerUserId,
      candidateEmail: candidate?.email,
      candidateName: candidate?.fullName,
    });
    participants = await changeMeetingParticipants(id, inputs, toActor(principal));
  }

  const meeting = await rescheduleMeeting(
    id,
    {
      organizerUserId,
      meetingType: input.meetingType,
      startsAt: input.startsAt,
      durationMinutes: input.durationMinutes,
      timezone: input.timezone,
      description: input.description,
    },
    toActor(principal)
  );

  await runCalendarSync({
    meetingId: meeting.id,
    operationType: "update",
    actor: toActor(principal),
  });
  const synced = await getMeeting(meeting.id);
  return { meeting: synced ?? meeting, participants: participants ?? details.participants };
}

export async function cancelMeetingForPrincipal(
  id: string,
  principal: ServerPrincipal
): Promise<Meeting> {
  const { meeting } = await requireMeetingAccess(principal, id);
  if (meeting.status === "cancelled") {
    throw new MeetingCommandError("Meeting is already cancelled.", "invalid_meeting");
  }
  if (meeting.status === "completed") {
    throw new MeetingCommandError("Completed meetings cannot be cancelled.", "invalid_meeting");
  }
  const cancelled = await setMeetingStatus(id, "cancelled", toActor(principal));
  await runCalendarSync({
    meetingId: cancelled.id,
    operationType: "cancel",
    actor: toActor(principal),
  });
  return (await getMeeting(cancelled.id)) ?? cancelled;
}

export function meetingCommandErrorStatus(error: unknown): number {
  if (error instanceof MeetingCommandError) return error.status;
  if (error instanceof MeetingError) return error.code === "not_found" ? 404 : 400;
  return 500;
}

export function meetingCommandErrorCode(error: unknown): string {
  if (error instanceof MeetingCommandError) return error.code;
  if (error instanceof MeetingError) return error.code;
  return "calendar_operation_failed";
}
