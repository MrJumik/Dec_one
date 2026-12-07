import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";

import {
  isProtectedRole,
  normalizeRoleId,
  type AccessRole,
  type Permission,
  type Role,
} from "@/features/auth/types/auth.types";
import {
  DEFAULT_ROLES,
  normalizeRole,
} from "@/lib/access-control/defaults";
import { resolveEffectiveAccess } from "@/lib/access-control/effective-permissions";
import { loadServerRoles } from "@/lib/access-control/server-roles";
import {
  ACTOR_SESSION_COOKIE,
  IMPERSONATION_HEADER,
  readActorSessionToken,
  readImpersonationToken,
} from "@/lib/auth/session-token";
import {
  getImpersonationSession,
  recordServerAuditEvent,
} from "@/lib/auth/server-audit";
import {
  isImpersonationTargetAllowed,
  resolveServerUser,
  type ServerUserRecord,
} from "@/lib/auth/server-user-catalog";

export interface ServerPrincipal {
  userId: string;
  role: Role;
  actorId: string;
  actorName: string;
  actorRole: Role;
  /** Server-catalog base grants; `undefined` means unrestricted. */
  allowedBaseIds?: string[];
  /** Effective permissions resolved from the server user record, not role defaults alone. */
  permissionSet: ReadonlySet<Permission>;
  impersonationSessionId?: string;
}

interface PrincipalSuccess {
  ok: true;
  principal: ServerPrincipal;
}

interface PrincipalFailure {
  ok: false;
  response: NextResponse;
}

interface ActorPayload {
  userId: string;
  fullName: string;
  role: Role;
}

function unauthorized(message = "Authentication required."): NextResponse {
  return NextResponse.json(
    { code: "unauthorized", message },
    { status: 401 }
  );
}

function forbidden(message = "You do not have permission to perform this action."): NextResponse {
  return NextResponse.json(
    { code: "forbidden", message },
    { status: 403 }
  );
}

function isExpired(value: string, now = Date.now()): boolean {
  const timestamp = Date.parse(value);
  return !Number.isFinite(timestamp) || timestamp <= now;
}

function userHasPermission(
  user: ServerUserRecord,
  permission: Permission,
  roles: readonly AccessRole[] = DEFAULT_ROLES
): boolean {
  return buildPrincipal(user, roles).permissionSet.has(permission);
}

function buildPrincipal(
  user: ServerUserRecord,
  roles: readonly AccessRole[] = DEFAULT_ROLES
): ServerPrincipal {
  const roleRecord = roles.find((entry) => entry.id === user.role);
  const access = resolveEffectiveAccess({
    role: user.role,
    roleRecord: roleRecord ? normalizeRole(roleRecord) : null,
    userStatus: user.status,
    allowPermissions: user.authUser.allowPermissions,
    denyPermissions: user.authUser.denyPermissions,
    dataScopes: user.authUser.dataScopes,
    customScopes: user.authUser.customScopes,
  });

  return {
    userId: user.id,
    role: user.role,
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    allowedBaseIds: user.authUser.allowedBaseIds,
    permissionSet: access.permissionSet,
  };
}

/** Re-resolves the actor from the current user catalog instead of trusting the cookie role. */
async function resolveCurrentActor(actor: ActorPayload): Promise<ServerUserRecord | null> {
  const current = await resolveServerUser({ userId: actor.userId });
  if (!current || current.status !== "active") {
    return null;
  }

  if (normalizeRoleId(actor.role) !== current.role || !isProtectedRole(current.role)) {
    return null;
  }

  if (!userHasPermission(current, "impersonate_users", await loadServerRoles())) {
    return null;
  }

  return current;
}

async function recordDeniedImpersonation(input: {
  actorId: string;
  actorName: string;
  actorRole: Role;
  targetId: string | null;
  targetName: string | null;
  reason: string;
}): Promise<void> {
  await recordServerAuditEvent({
    action: "impersonation_denied",
    actorId: input.actorId,
    actorName: input.actorName,
    actorRole: input.actorRole,
    targetId: input.targetId,
    targetName: input.targetName,
    metadata: { reason: input.reason },
  }).catch(() => undefined);
}

async function readServerPrincipal(): Promise<PrincipalSuccess | PrincipalFailure> {
  const cookieStore = await cookies();
  const actor = readActorSessionToken(cookieStore.get(ACTOR_SESSION_COOKIE)?.value);

  if (!actor) {
    return { ok: false, response: unauthorized() };
  }

  const actorRecord = await resolveServerUser({ userId: actor.userId });
  if (!actorRecord || actorRecord.status !== "active") {
    return { ok: false, response: unauthorized() };
  }

  const roles = await loadServerRoles();
  const principal: ServerPrincipal = buildPrincipal(actorRecord, roles);

  const token = (await headers()).get(IMPERSONATION_HEADER);
  if (!token) {
    return { ok: true, principal };
  }

  const meta = readImpersonationToken(token);
  const currentActor = await resolveCurrentActor(actor);
  const record = meta ? await getImpersonationSession(meta.sessionId) : null;
  const target = meta ? await resolveServerUser({ userId: meta.targetId }) : null;
  const now = Date.now();

  const invalid =
    !meta ||
    !currentActor ||
    !record ||
    !target ||
    Boolean(record.revokedAt) ||
    record.actorId !== currentActor.id ||
    record.targetId !== meta.targetId ||
    meta.actorId !== currentActor.id ||
    meta.targetId !== target.id ||
    meta.actorRole !== currentActor.role ||
    meta.targetRole !== target.role ||
    record.targetRole !== target.role ||
    !isImpersonationTargetAllowed(target) ||
    isExpired(meta.expiresAt, now) ||
    isExpired(record.expiresAt, now);

  if (invalid) {
    await recordDeniedImpersonation({
      actorId: actorRecord.id,
      actorName: actorRecord.fullName,
      actorRole: actorRecord.role,
      targetId: meta?.targetId ?? null,
      targetName: meta?.targetName ?? null,
      reason: "invalid_or_expired_token",
    });

    return { ok: false, response: unauthorized("Impersonation session is invalid or expired.") };
  }

  const targetPrincipal = buildPrincipal(target, roles);

  return {
    ok: true,
    principal: {
      ...targetPrincipal,
      actorId: actorRecord.id,
      actorName: actorRecord.fullName,
      actorRole: actorRecord.role,
      impersonationSessionId: meta.sessionId,
    },
  };
}

async function requireApiPermission(
  permission: Permission
): Promise<PrincipalSuccess | PrincipalFailure> {
  const result = await readServerPrincipal();
  if (!result.ok) {
    return result;
  }

  if (!result.principal.permissionSet.has(permission)) {
    return { ok: false, response: forbidden() };
  }

  return result;
}

async function requireSuperAdminActor(): Promise<PrincipalSuccess | PrincipalFailure> {
  const cookieStore = await cookies();
  const actor = readActorSessionToken(cookieStore.get(ACTOR_SESSION_COOKIE)?.value);

  if (!actor) {
    return { ok: false, response: unauthorized() };
  }

  const current = await resolveCurrentActor(actor);
  if (!current) {
    return { ok: false, response: forbidden("Super Administrator access required.") };
  }

  if ((await headers()).has(IMPERSONATION_HEADER)) {
    return { ok: false, response: forbidden("Impersonated sessions cannot start impersonation.") };
  }

  const principal = buildPrincipal(current, await loadServerRoles());
  return {
    ok: true,
    principal: {
      ...principal,
      actorId: current.id,
      actorName: current.fullName,
      actorRole: current.role,
    },
  };
}

export {
  buildPrincipal as buildServerPrincipal,
  forbidden,
  IMPERSONATION_HEADER,
  readServerPrincipal,
  requireApiPermission,
  requireSuperAdminActor,
  unauthorized,
};
