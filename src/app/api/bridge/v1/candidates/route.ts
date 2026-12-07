import { NextResponse } from "next/server";

import {
  getAnalyticsProcessRules,
  validateRejectionReason,
} from "@/features/analytics/services/analytics-process-rules.service";
import { analyticsActorFromPrincipal } from "@/features/analytics/utils/analytics-actor";
import { requireBridgeScope } from "@/features/bridge/services/bridge-auth.service";
import {
  ensureBridgeDepartments,
  resolvePositionDepartmentIds,
} from "@/features/bridge/services/department-catalog.service";
import { buildBridgeCandidate } from "@/features/bridge/services/bridge-candidate.service";
import { persistBridgeResumeFile } from "@/features/bridge/services/bridge-resume.service";
import { bridgeCandidateSchema } from "@/features/bridge/types/bridge-candidate.schema";
import { mergeCvFieldsIntoCandidate } from "@/features/candidates/utils/merge-cv-fields-into-candidate";
import type { Position } from "@/features/positions/types/position.types";
import { withVacancyBaseDefaults } from "@/features/positions/utils/position-helpers";
import { resolveVacancyBase } from "@/features/positions/utils/vacancy-base";
import { createCandidateAccessChecker } from "@/lib/access-control/candidate-access";
import { createServerEntityAccess } from "@/lib/access-control/server-scope";
import {
  findExistingBridgeCandidate,
  toBridgeDuplicateMatch,
} from "@/lib/duplicate-detection/bridge-candidate-lookup";
import type { DuplicateMatch } from "@/lib/duplicate-detection/types";
import { assertBaseAccess, resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";
import { listLocalEntities } from "@/lib/local-db/app-state-db";
import { createPersistedCandidate } from "@/lib/local-db/candidate-create";
import { deleteCandidateFile } from "@/lib/local-db/candidate-file-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function error(code: string, message: string, status: number): NextResponse {
  return NextResponse.json({ code, message }, { status });
}

function duplicateResponse(duplicate: DuplicateMatch): NextResponse {
  const candidate = { ...duplicate.candidate, matchedBy: duplicate.matchedBy };
  return NextResponse.json(
    {
      code: "DUPLICATE_CANDIDATE",
      message: "Duplicate candidate found.",
      candidate,
      details: { candidate },
    },
    { status: 409 }
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireBridgeScope(request, "candidates:create");
  if (!auth.ok) return auth.response;

  const parsed = bridgeCandidateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return error("invalid_request", "Invalid candidate payload.", 400);
  }
  const input = parsed.data;

  const accessibleBaseIds = await resolveAccessibleBaseIds(auth.principal);
  const positions = (await listLocalEntities<Position>("positions")).map(withVacancyBaseDefaults);
  const vacancy = positions.find((position) => position.id === input.vacancyId);

  if (!vacancy) {
    return error("vacancy_not_found", "Unknown vacancyId.", 404);
  }

  const access = await createServerEntityAccess(auth.principal);
  if (!access.canAccessPosition(vacancy.id)) {
    return error("forbidden", "You do not have access to this vacancy.", 403);
  }
  if (vacancy.status !== "active") {
    return error("vacancy_not_active", "Candidates can only be added to an active vacancy.", 409);
  }

  const vacancyBase = resolveVacancyBase(vacancy, accessibleBaseIds);
  if (!vacancyBase.ok) {
    return error(vacancyBase.code, vacancyBase.message, 403);
  }

  const baseDenied = assertBaseAccess(vacancyBase.baseId, accessibleBaseIds);
  if (baseDenied) return baseDenied;

  const departments = await ensureBridgeDepartments();
  const departmentIds = resolvePositionDepartmentIds(
    departments,
    vacancy.departmentId ?? vacancy.department
  );

  const candidateAccess = await createCandidateAccessChecker(auth.principal, accessibleBaseIds);
  const existing = await findExistingBridgeCandidate({
    profileUrl: input.profileUrl,
    phone: input.phone,
    email: input.email,
    fullName: input.fullName,
  });
  if (existing) {
    return duplicateResponse(
      toBridgeDuplicateMatch(existing, candidateAccess.canAccess(existing.candidate))
    );
  }

  const stage = input.stage ?? "created";
  let candidate = buildBridgeCandidate({
    fullName: input.fullName,
    phone: input.phone,
    email: input.email,
    age: input.age,
    base: vacancyBase.baseId,
    stage,
    position: vacancy.name,
    recruiter: auth.principal.actorName,
    city: input.city,
    district: input.district,
    availableFrom: input.availableFrom,
    experience: input.experience,
    keywords: input.keywords,
    source: input.source ?? "other",
    seniority: input.seniority,
    rejectionReasonId: input.rejectionReasonId,
    vacancyId: vacancy.id,
    departmentId: departmentIds[0],
    notes: input.notes,
    resumeUrl: input.resumeUrl,
    profileUrl: input.profileUrl,
    avatarUrl: input.avatarUrl,
    avatarDataUrl: input.avatarDataUrl,
    actorId: auth.principal.userId,
    actorName: auth.principal.actorName,
  });

  const rejectionError = validateRejectionReason(candidate, await getAnalyticsProcessRules());
  if (rejectionError) {
    return error("rejection_reason_required", rejectionError, 400);
  }

  let resumeFilePath: string | undefined;
  if (input.resumeFile) {
    const resume = await persistBridgeResumeFile({
      file: input.resumeFile,
      base: vacancyBase.baseId,
      recruiter: auth.principal.actorName,
    });
    resumeFilePath = resume.document.filePath;
    const screened = resume.extraction
      ? mergeCvFieldsIntoCandidate(candidate, resume.extraction).patch
      : {};
    candidate = { ...candidate, ...screened, documents: [resume.document] };
  }

  const result = await createPersistedCandidate({
    candidate,
    access: candidateAccess,
    accessibleBaseIds,
    actor: analyticsActorFromPrincipal(auth.principal),
  });

  if (!result.success) {
    if (resumeFilePath) deleteCandidateFile(resumeFilePath);
    return duplicateResponse(result.duplicate);
  }

  return NextResponse.json({ data: result.candidate }, { status: 201 });
}
