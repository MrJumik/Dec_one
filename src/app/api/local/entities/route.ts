import { NextRequest, NextResponse } from "next/server";

import { analyticsActorFromPrincipal } from "@/features/analytics/utils/analytics-actor";
import {
  preparePositionMutation,
  recordPositionMutation,
} from "@/features/analytics/services/analytics-write.service";
import {
  isProtectedRole,
  normalizeRoleId,
  type Permission,
} from "@/features/auth/types/auth.types";
import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";
import type { Position } from "@/features/positions/types/position.types";
import {
  forbidden,
  readServerPrincipal,
  requireApiPermission,
} from "@/features/auth/utils/require-api-permission";
import { createCandidateAccessChecker } from "@/lib/access-control/candidate-access";
import { createServerEntityAccess } from "@/lib/access-control/server-scope";
import { resolveServerUser } from "@/lib/auth/server-user-catalog";
import {
  clearLocalEntities,
  listLocalEntities,
  upsertLocalEntities,
  type LocalEntityKind,
} from "@/lib/local-db/app-state-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface EntityPolicy {
  read: Permission;
  write: Permission;
  /** Write additionally requires an administrative role. */
  adminWrite?: boolean;
}

const ENTITY_POLICIES: Record<LocalEntityKind, EntityPolicy> = {
  users: { read: "view_candidates", write: "manage_users", adminWrite: true },
  roles: { read: "access_settings", write: "manage_roles", adminWrite: true },
  positions: { read: "view_positions", write: "create_positions" },
  applications: { read: "access_applications", write: "access_applications" },
  pipelineConfigs: { read: "access_pipeline", write: "manage_pipeline_stages" },
  pipelineStages: { read: "access_pipeline", write: "manage_pipeline_stages" },
  settings: { read: "access_settings", write: "access_settings" },
  candidateFields: { read: "view_candidates", write: "access_settings" },
  fieldRules: { read: "view_candidates", write: "access_settings" },
  candidates: { read: "view_candidates", write: "edit_candidates" },
  departments: {
    read: "view_positions",
    write: "manage_system_settings",
    adminWrite: true,
  },
};

const KIND_ALIASES: Readonly<Record<string, LocalEntityKind>> = {
  vacancies: "positions",
  "pipeline-stages": "pipelineStages",
  pipeline_configs: "pipelineConfigs",
};

function resolveEntityKind(value: unknown): LocalEntityKind | null {
  if (typeof value !== "string") return null;
  const alias = KIND_ALIASES[value];
  if (alias) return alias;
  return Object.prototype.hasOwnProperty.call(ENTITY_POLICIES, value)
    ? (value as LocalEntityKind)
    : null;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAdministrativeRole(role: string): boolean {
  return role === "super_admin" || role === "admin";
}

async function requireEntityPermission(
  kind: LocalEntityKind,
  mode: "read" | "write"
): Promise<NextResponse | null> {
  const policy = ENTITY_POLICIES[kind];
  const result = await requireApiPermission(policy[mode]);
  if (!result.ok) return result.response;

  if (mode === "write" && policy.adminWrite && !isAdministrativeRole(result.principal.role)) {
    return forbidden();
  }

  return null;
}

/** Import and status changes are administrative operations, never a client-role shortcut. */
async function requirePrivilegedOperation(principal: ServerPrincipal): Promise<NextResponse | null> {
  const result = await requireApiPermission("manage_system_settings");
  if (!result.ok) return result.response;
  if (!isAdministrativeRole(principal.role)) return forbidden();
  return null;
}

async function validateUserWrites(
  items: Array<Record<string, unknown>>,
  principal: ServerPrincipal
): Promise<NextResponse | null> {
  const cache = new Map<string, Awaited<ReturnType<typeof resolveServerUser>>>();

  for (const item of items) {
    if (typeof item.id !== "string") continue;

    let existing = cache.get(item.id);
    if (existing === undefined) {
      existing = await resolveServerUser({ userId: item.id });
      cache.set(item.id, existing);
    }

    const requestedRole =
      typeof item.role === "string" ? (normalizeRoleId(item.role) ?? item.role) : null;
    const protectedTargetChanged = Boolean(
      existing &&
        isProtectedRole(existing.role) &&
        ((requestedRole !== null && requestedRole !== existing.role) ||
          (typeof item.status === "string" && item.status !== existing.status) ||
          (typeof item.email === "string" &&
            item.email.trim().toLowerCase() !== existing.email) ||
          (typeof item.fullName === "string" && item.fullName !== existing.fullName))
    );
    const becomesProtected = Boolean(
      requestedRole &&
        isProtectedRole(requestedRole) &&
        (!existing || !isProtectedRole(existing.role))
    );

    if ((protectedTargetChanged || becomesProtected) && principal.role !== "super_admin") {
      return forbidden("Protected users can only be changed by a Super Administrator.");
    }

    if (item.id === principal.userId && item.status === "inactive") {
      return forbidden("You cannot deactivate your own account.");
    }
  }

  return null;
}

function validateRoleWrites(
  items: Array<Record<string, unknown>>,
  principal: ServerPrincipal
): NextResponse | null {
  if (principal.role === "super_admin") return null;

  const protectedRole = items.find((item) => item.protected === true);
  return protectedRole
    ? forbidden("Protected roles can only be changed by a Super Administrator.")
    : null;
}

function invalidKind(): NextResponse {
  return NextResponse.json(
    { code: "invalid_entity_kind", message: "Unknown entity type." },
    { status: 400 }
  );
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await readServerPrincipal();
  if (!auth.ok) return auth.response;

  const kind = resolveEntityKind(request.nextUrl.searchParams.get("kind"));
  if (!kind) return invalidKind();

  const denied = await requireEntityPermission(kind, "read");
  if (denied) return denied;

  const access = await createServerEntityAccess(auth.principal);
  const candidateAccess =
    kind === "candidates" ? await createCandidateAccessChecker(auth.principal) : null;

  const items = ((await listLocalEntities<unknown>(kind)) as Array<Record<string, unknown>>).filter(
    (item) =>
      access.canAccessEntity(kind, item) &&
      (!candidateAccess || candidateAccess.canAccess(item as never))
  );

  return NextResponse.json({ items });
}

interface PutBody {
  kind?: unknown;
  items?: unknown;
  import?: unknown;
  status?: unknown;
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const auth = await readServerPrincipal();
  if (!auth.ok) return auth.response;

  const body = (await request.json().catch(() => null)) as PutBody | null;
  const kind = resolveEntityKind(body?.kind);

  if (!body || !kind || !Array.isArray(body.items) || !body.items.every(isPlainRecord)) {
    return NextResponse.json(
      { code: "invalid_payload", message: "kind and an array of object items are required." },
      { status: 400 }
    );
  }
  if (body.import !== undefined && typeof body.import !== "boolean") {
    return NextResponse.json(
      { code: "invalid_payload", message: "import must be a boolean." },
      { status: 400 }
    );
  }
  if (body.status !== undefined && typeof body.status !== "string") {
    return NextResponse.json(
      { code: "invalid_payload", message: "status must be a string." },
      { status: 400 }
    );
  }

  if (body.items.length > 2000) {
    return NextResponse.json({ code: "payload_too_large", message: "Too many records." }, { status: 413 });
  }

  const isPrivilegedOperation = body.import === true || body.status !== undefined;
  if (
    isPrivilegedOperation &&
    (kind === "users" || kind === "roles") &&
    auth.principal.role !== "super_admin"
  ) {
    return forbidden("This import requires Super Administrator access.");
  }

  const operationDenied = isPrivilegedOperation
    ? await requirePrivilegedOperation(auth.principal)
    : await requireEntityPermission(kind, "write");
  if (operationDenied) return operationDenied;

  if (kind === "users") {
    const invalid = await validateUserWrites(body.items, auth.principal);
    if (invalid) return invalid;
  }
  if (kind === "roles") {
    const invalid = validateRoleWrites(body.items, auth.principal);
    if (invalid) return invalid;
  }

  let itemsToPersist: readonly unknown[] = body.items;
  let positionBefore: Position[] = [];
  let positionAfter: Position[] = [];
  const now = new Date().toISOString();

  if (kind === "positions") {
    positionBefore = await listLocalEntities<Position>("positions");
    const beforeById = new Map(positionBefore.map((position) => [position.id, position]));

    positionAfter = body.items.map((item) => {
      const incoming = item as unknown as Position;
      const next = preparePositionMutation(beforeById.get(incoming.id), incoming, now);
      return { ...next, updatedAt: now };
    });
    itemsToPersist = positionAfter;
  }

  const result = await upsertLocalEntities(kind, itemsToPersist);

  if (kind === "positions") {
    const beforeById = new Map(positionBefore.map((position) => [position.id, position]));
    const actor = body.import === true ? undefined : analyticsActorFromPrincipal(auth.principal);

    for (const position of positionAfter) {
      await recordPositionMutation(beforeById.get(position.id), position, actor, now);
    }
  }

  return NextResponse.json({ ok: true, ...result });
}

export async function DELETE(request: NextRequest): Promise<NextResponse> {
  const auth = await readServerPrincipal();
  if (!auth.ok) return auth.response;

  const kind = resolveEntityKind(request.nextUrl.searchParams.get("kind"));
  if (kind !== "applications") return invalidKind();

  const permission = await requireApiPermission("access_applications");
  if (!permission.ok) return permission.response;

  if (
    auth.principal.role !== "super_admin" &&
    auth.principal.role !== "admin" &&
    auth.principal.role !== "team_lead"
  ) {
    return forbidden();
  }

  const deleted = await clearLocalEntities("applications");
  return NextResponse.json({ ok: true, deleted });
}
