import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";
import type {
  CandidateAccessChecker,
  CandidateAccessSubject,
} from "@/lib/access-control/candidate-access";
import { getCandidate } from "@/lib/local-db/candidate-db";
import type { Meeting, MeetingParticipant } from "@/features/calendar/types/calendar.types";

/**
 * Calendar visibility is server-authoritative. A recruiter without
 * `view_team_calendars` sees only meetings they organize or attend, and any
 * candidate-linked meeting additionally passes the candidate scope check.
 */
export function createMeetingVisibilityChecker(input: {
  principal: ServerPrincipal;
  candidateAccess: CandidateAccessChecker;
  candidatesById: ReadonlyMap<string, CandidateAccessSubject>;
}): (meeting: Meeting, participants: readonly MeetingParticipant[]) => boolean {
  const canViewTeam = input.principal.permissionSet.has("view_team_calendars");

  return (meeting, participants) => {
    if (meeting.candidateId) {
      const candidate = input.candidatesById.get(meeting.candidateId);
      if (!candidate || !input.candidateAccess.canAccess(candidate)) return false;
    }

    if (canViewTeam) return true;
    if (meeting.organizerUserId === input.principal.userId) return true;

    return participants.some((participant) => participant.internalUserId === input.principal.userId);
  };
}

/**
 * Editing is limited to the organizer, an active internal attendee, or a user
 * with team-calendar oversight. Viewing alone never grants mutation rights.
 */
export function canManageMeeting(
  meeting: Meeting,
  participants: readonly MeetingParticipant[],
  principal: ServerPrincipal
): boolean {
  if (meeting.organizerUserId === principal.userId) return true;
  if (participants.some((participant) => participant.internalUserId === principal.userId)) {
    return true;
  }
  return principal.permissionSet.has("view_team_calendars");
}

export async function loadMeetingCandidates(
  meetings: readonly Meeting[]
): Promise<Map<string, CandidateAccessSubject>> {
  const candidatesById = new Map<string, CandidateAccessSubject>();
  const ids = [...new Set(meetings.map((meeting) => meeting.candidateId).filter(Boolean))] as string[];

  for (const id of ids) {
    const candidate = await getCandidate(id);
    if (candidate) candidatesById.set(id, candidate);
  }

  return candidatesById;
}
