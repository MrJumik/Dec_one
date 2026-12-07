import { NextResponse, type NextRequest } from "next/server";

import {
  createMeetingVisibilityChecker,
  loadMeetingCandidates,
} from "@/features/calendar/services/calendar-access";
import {
  cancelMeetingForPrincipal,
  updateMeetingForPrincipal,
} from "@/features/calendar/services/meeting-command.service";
import { getMeetingDetails } from "@/features/calendar/services/meeting.service";
import { meetingErrorResponse } from "@/features/calendar/utils/meeting-error-response";
import { updateMeetingSchema } from "@/features/calendar/utils/meeting-validation";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { createCandidateAccessChecker } from "@/lib/access-control/candidate-access";
import { apiError, resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("view_calendar");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const details = await getMeetingDetails(id);
  if (!details) return apiError("not_found", "Meeting not found.", 404);

  const accessibleBaseIds = await resolveAccessibleBaseIds(auth.principal);
  const candidateAccess = await createCandidateAccessChecker(auth.principal, accessibleBaseIds);
  const candidatesById = await loadMeetingCandidates([details.meeting]);
  const canView = createMeetingVisibilityChecker({
    principal: auth.principal,
    candidateAccess,
    candidatesById,
  });

  if (!canView(details.meeting, details.participants)) {
    return apiError("forbidden", "You do not have access to this meeting.", 403);
  }

  return NextResponse.json({ data: details });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("edit_meetings");
  if (!auth.ok) return auth.response;

  const parsed = updateMeetingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return apiError("invalid_request", "Invalid meeting update.", 400);
  }

  const { id } = await context.params;
  try {
    const data = await updateMeetingForPrincipal(id, parsed.data, auth.principal);
    return NextResponse.json({ data });
  } catch (error) {
    return meetingErrorResponse(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission("cancel_meetings");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const data = await cancelMeetingForPrincipal(id, auth.principal);
    return NextResponse.json({ data });
  } catch (error) {
    return meetingErrorResponse(error);
  }
}
