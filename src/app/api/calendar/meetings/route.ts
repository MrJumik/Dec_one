import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import {
  createMeetingVisibilityChecker,
  loadMeetingCandidates,
} from "@/features/calendar/services/calendar-access";
import { createMeetingForPrincipal } from "@/features/calendar/services/meeting-command.service";
import { listCalendarMeetings } from "@/features/calendar/services/meeting.service";
import type { MeetingParticipant } from "@/features/calendar/types/calendar.types";
import { meetingErrorResponse } from "@/features/calendar/utils/meeting-error-response";
import { createMeetingSchema } from "@/features/calendar/utils/meeting-validation";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { createCandidateAccessChecker } from "@/lib/access-control/candidate-access";
import { apiError, resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  recruiterId: z.string().min(1).optional(),
  employeeId: z.string().min(1).optional(),
  candidateId: z.string().min(1).optional(),
  vacancyId: z.string().min(1).optional(),
  meetingType: z.enum(["initial", "technical", "final", "other"]).optional(),
  status: z.enum(["planned", "confirmed", "completed", "cancelled"]).optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission("view_calendar");
  if (!auth.ok) return auth.response;

  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return apiError("invalid_query", "Invalid calendar query.", 400);

  const from = Date.parse(parsed.data.from);
  const to = Date.parse(parsed.data.to);
  if (!Number.isFinite(from) || !Number.isFinite(to) || to < from) {
    return apiError("invalid_query", "Invalid calendar date range.", 400);
  }

  const result = await listCalendarMeetings({
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    recruiterId: parsed.data.recruiterId,
    employeeId: parsed.data.employeeId,
    candidateId: parsed.data.candidateId,
    vacancyId: parsed.data.vacancyId,
    meetingType: parsed.data.meetingType,
    status: parsed.data.status,
  });

  const accessibleBaseIds = await resolveAccessibleBaseIds(auth.principal);
  const candidateAccess = await createCandidateAccessChecker(auth.principal, accessibleBaseIds);
  const candidatesById = await loadMeetingCandidates(result.meetings);
  const canView = createMeetingVisibilityChecker({
    principal: auth.principal,
    candidateAccess,
    candidatesById,
  });

  const meetings = result.meetings.filter((meeting) =>
    canView(meeting, result.participantsByMeeting[meeting.id] ?? [])
  );
  const participantsByMeeting: Record<string, MeetingParticipant[]> = {};
  for (const meeting of meetings) {
    participantsByMeeting[meeting.id] = result.participantsByMeeting[meeting.id] ?? [];
  }

  return NextResponse.json({ data: { meetings, participantsByMeeting, total: meetings.length } });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission("create_meetings");
  if (!auth.ok) return auth.response;

  const parsed = createMeetingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return apiError("invalid_request", "Invalid meeting payload.", 400);
  }

  try {
    const data = await createMeetingForPrincipal(parsed.data, auth.principal);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return meetingErrorResponse(error);
  }
}
