import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import {
  createMeetingVisibilityChecker,
  loadMeetingCandidates,
} from "@/features/calendar/services/calendar-access";
import { checkMeetingAvailability } from "@/features/calendar/services/availability.service";
import { getMeetingDetails } from "@/features/calendar/services/meeting.service";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { createCandidateAccessChecker } from "@/lib/access-control/candidate-access";
import { apiError, resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  meetingId: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  durationMinutes: z.number().int().min(5).max(480),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission("view_calendar");
  if (!auth.ok) return auth.response;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("invalid_request", "Invalid availability request.", 400);

  const from = Date.parse(parsed.data.from);
  const to = Date.parse(parsed.data.to);
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) {
    return apiError("invalid_request", "Invalid availability window.", 400);
  }

  const details = await getMeetingDetails(parsed.data.meetingId);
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

  try {
    const data = await checkMeetingAvailability({
      meetingId: parsed.data.meetingId,
      from: new Date(from).toISOString(),
      to: new Date(to).toISOString(),
      durationMinutes: parsed.data.durationMinutes,
    });
    return NextResponse.json({ data });
  } catch (error) {
    console.error("[Calendar] Availability check failed:", error);
    return apiError("availability_failed", "Availability could not be checked.", 500);
  }
}
