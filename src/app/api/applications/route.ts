import { NextResponse } from "next/server";

import type { Application, ApplicationStatus } from "@/features/applications/types/application.types";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { applicationRepository } from "@/lib/repositories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ApplicationAction =
  | { action: "takeIntoWork"; applicationId: string; ownerId: string; candidateId: string }
  | { action: "reassignOwner"; applicationId: string; ownerId: string }
  | { action: "updateStatus"; applicationId: string; status: ApplicationStatus };

function parseAction(body: unknown): ApplicationAction | null {
  if (typeof body !== "object" || body === null) return null;
  const record = body as Record<string, unknown>;
  if (typeof record.applicationId !== "string" || !record.applicationId) return null;

  if (record.action === "takeIntoWork") {
    if (typeof record.ownerId !== "string" || typeof record.candidateId !== "string") return null;
    return {
      action: "takeIntoWork",
      applicationId: record.applicationId,
      ownerId: record.ownerId,
      candidateId: record.candidateId,
    };
  }

  if (record.action === "reassignOwner") {
    if (typeof record.ownerId !== "string") return null;
    return {
      action: "reassignOwner",
      applicationId: record.applicationId,
      ownerId: record.ownerId,
    };
  }

  if (record.action === "updateStatus" && typeof record.status === "string") {
    return {
      action: "updateStatus",
      applicationId: record.applicationId,
      status: record.status as ApplicationStatus,
    };
  }

  return null;
}

function errorResponse(error: unknown): NextResponse {
  const message = error instanceof Error ? error.message : "Application operation failed.";
  return NextResponse.json({ message }, { status: 400 });
}

export async function GET(request: Request): Promise<NextResponse> {
  const auth = await requireApiPermission("access_applications");
  if (!auth.ok) return auth.response;

  const id = new URL(request.url).searchParams.get("id");
  try {
    const data: Application | Application[] | null = id
      ? await applicationRepository.getById(id)
      : await applicationRepository.getAll();
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireApiPermission("access_applications");
  if (!auth.ok) return auth.response;

  const action = parseAction(await request.json().catch(() => null));
  if (!action) {
    return NextResponse.json({ message: "Invalid application action." }, { status: 400 });
  }

  try {
    switch (action.action) {
      case "takeIntoWork": {
        const data = await applicationRepository.takeIntoWork(
          action.applicationId,
          action.ownerId,
          action.candidateId
        );
        return NextResponse.json({ data });
      }
      case "reassignOwner": {
        const data = await applicationRepository.reassignOwner(
          action.applicationId,
          action.ownerId
        );
        return NextResponse.json({ data });
      }
      case "updateStatus": {
        await applicationRepository.updateStatus(action.applicationId, action.status);
        return NextResponse.json({ data: null });
      }
    }
  } catch (error) {
    return errorResponse(error);
  }
}
