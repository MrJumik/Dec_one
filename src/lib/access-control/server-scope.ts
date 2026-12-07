import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";
import type { DataScopeModule } from "@/features/auth/types/auth.types";
import type { ManagedUser } from "@/features/users/types/user.types";

import { normalizeCandidateBaseIds } from "@/features/candidates/constants/candidate-bases";
import { canAccessBase } from "@/features/candidates/utils/candidate-access";
import { DEFAULT_ROLES, normalizeRole } from "@/lib/access-control/defaults";
import { resolveEffectiveAccess } from "@/lib/access-control/effective-permissions";
import { isSubjectInScope } from "@/lib/access-control/scopes";
import { buildScopeSubject } from "@/lib/access-control/subjects";
import { DEMO_MANAGED_USERS } from "@/lib/demo/seeds/demo-users.seed";
import {
  listLocalEntities,
  type LocalEntityKind,
} from "@/lib/local-db/app-state-db";
import { resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";
import type { ScopeContext, ScopeSubject } from "@/lib/access-control/types";

type ScopeUser = Pick<
  ManagedUser,
  | "id"
  | "fullName"
  | "department"
  | "teamLead"
  | "allowPermissions"
  | "denyPermissions"
  | "dataScopes"
  | "customScopes"
>;

async function listScopeUsers(): Promise<ScopeUser[]> {
  const byId = new Map<string, ScopeUser>();

  for (const user of DEMO_MANAGED_USERS) {
    byId.set(user.id, {
      id: user.id,
      fullName: user.fullName,
      department: user.department,
      teamLead: user.teamLead,
      allowPermissions: user.allowPermissions,
      denyPermissions: user.denyPermissions,
      dataScopes: user.dataScopes,
      customScopes: user.customScopes,
    });
  }

  if (isLocalSqliteDriver()) {
    try {
      for (const user of await listLocalEntities<ManagedUser>("users")) {
        byId.set(user.id, {
          id: user.id,
          fullName: user.fullName,
          department: user.department,
          teamLead: user.teamLead,
          allowPermissions: user.allowPermissions,
          denyPermissions: user.denyPermissions,
          dataScopes: user.dataScopes,
          customScopes: user.customScopes,
        });
      }
    } catch (error) {
      console.error("[Access] Could not load persisted users for scoping:", error);
    }
  }

  return [...byId.values()];
}

export interface ServerScopeChecker {
  context: ScopeContext;
  canAccess: (module: DataScopeModule, subject: ScopeSubject) => boolean;
}

/**
 * Server-side counterpart of the browser's data-scope filtering. API routes
 * must use this instead of trusting client-side scoped lists.
 */
export async function createServerScopeChecker(
  principal: ServerPrincipal
): Promise<ServerScopeChecker> {
  const users = await listScopeUsers();
  const currentUser =
    users.find((user) => user.id === principal.userId) ??
    users.find((user) => user.fullName === principal.actorName) ??
    null;

  const actor = {
    id: principal.userId,
    fullName: principal.actorName,
    department: currentUser?.department ?? null,
    teamLead: currentUser?.teamLead ?? null,
  };

  const roleRecord = DEFAULT_ROLES.find((role) => role.id === principal.role);
  const access = resolveEffectiveAccess({
    role: principal.role,
    roleRecord: roleRecord ? normalizeRole(roleRecord) : null,
    userStatus: "active",
    allowPermissions: currentUser?.allowPermissions,
    denyPermissions: currentUser?.denyPermissions,
    dataScopes: currentUser?.dataScopes,
    customScopes: currentUser?.customScopes,
  });

  const context: ScopeContext = { actor, users };

  return {
    context,
    canAccess: (module, subject) => isSubjectInScope(access, module, subject, context),
  };
}

function readBaseIds(item: Record<string, unknown>): string[] | undefined {
  const value = item.baseIds ?? item.allowedBaseIds;
  return Array.isArray(value) ? (normalizeCandidateBaseIds(value) ?? undefined) : undefined;
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

export interface ServerEntityAccess {
  canAccessEntity: (
    kind: LocalEntityKind,
    item: Record<string, unknown>
  ) => boolean;
  canAccessPosition: (positionId: string) => boolean;
}

/**
 * One server-side authorization boundary for persisted local entities.
 * It combines data-base grants, per-position grants, and role data scopes so
 * API routes and server-rendered pages cannot disagree.
 */
export async function createServerEntityAccess(
  principal: ServerPrincipal
): Promise<ServerEntityAccess> {
  const accessibleBaseIds = await resolveAccessibleBaseIds(principal);
  const scope = await createServerScopeChecker(principal);
  const positions = await listLocalEntities<Record<string, unknown>>("positions");

  function canAccessEntity(
    kind: LocalEntityKind,
    item: Record<string, unknown>
  ): boolean {
    if (kind === "pipelineConfigs") {
      return canAccessBase(typeof item.id === "string" ? item.id : undefined, accessibleBaseIds);
    }

    if (kind === "positions") {
      const baseIds = readBaseIds(item);
      if (baseIds) {
        if (baseIds.length === 0) return false;
        if (!baseIds.some((baseId) => canAccessBase(baseId, accessibleBaseIds))) return false;
      }

      const allowedUserIds = item.allowedUserIds;
      const allowedRecruiterIds = item.allowedRecruiterIds;
      const identityMatches = (allowed: readonly unknown[]): boolean =>
        allowed.some(
          (entry) =>
            entry === principal.userId ||
            entry === principal.actorName ||
            (typeof item.recruiter === "string" && entry === item.recruiter)
        );

      if (
        (Array.isArray(allowedUserIds) &&
          allowedUserIds.length > 0 &&
          !identityMatches(allowedUserIds)) ||
        (Array.isArray(allowedRecruiterIds) &&
          allowedRecruiterIds.length > 0 &&
          !identityMatches(allowedRecruiterIds))
      ) {
        return false;
      }

      const recruiter = readString(item.recruiter);
      const hiringManager = readString(item.hiringManager);
      const subject = buildScopeSubject(scope.context, {
        id: readString(item.id),
        ownerName: recruiter,
        department: readString(item.department) ?? undefined,
        relatedNames: [recruiter, hiringManager],
      });
      return scope.canAccess("positions", subject);
    }

    if (kind === "applications") {
      const baseId =
        typeof item.baseId === "string"
          ? item.baseId
          : typeof item.candidateBaseId === "string"
            ? item.candidateBaseId
            : undefined;
      if (baseId && !canAccessBase(baseId, accessibleBaseIds)) return false;

      if (typeof item.positionId === "string") {
        const position = positions.find((entry) => entry.id === item.positionId);
        if (position && !canAccessEntity("positions", position)) {
          return false;
        }
      }

      const owner = item.owner as { id?: unknown; name?: unknown } | null;
      const ownerName = readString(owner?.name) ?? readString(item.ownerName);
      const subject = buildScopeSubject(scope.context, {
        id: readString(item.id),
        ownerId: readString(owner?.id) ?? readString(item.ownerId),
        ownerName,
        department: readString(item.department) ?? undefined,
        relatedNames: [readString(item.positionTitle), readString(item.department)],
      });
      return scope.canAccess("applications", subject);
    }

    return true;
  }

  return {
    canAccessEntity,
    canAccessPosition: (positionId) => {
      const position = positions.find((entry) => entry.id === positionId);
      return position ? canAccessEntity("positions", position) : false;
    },
  };
}
