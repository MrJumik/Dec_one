"use client";

import { useCallback, useMemo } from "react";

import { useSession } from "@/features/auth/context/session-context";
import type {
  AccessAuditAction,
  DataScopeModule,
} from "@/features/auth/types/auth.types";
import { useUsersStore } from "@/features/users/stores/users.store";

import { resolveEffectiveAccess } from "@/lib/access-control/effective-permissions";
import { filterByDataScope, isSubjectInScope } from "@/lib/access-control/scopes";
import { useAccessControlStore } from "@/lib/access-control/store";
import type {
  EffectiveAccess,
  ScopeActor,
  ScopeContext,
  ScopeSubject,
} from "@/lib/access-control/types";

export interface EffectiveAccessResult {
  access: EffectiveAccess;
  actor: ScopeActor | null;
  scopeContext: ScopeContext;
}

export function useEffectiveAccess(): EffectiveAccessResult {
  const { session } = useSession();
  const users = useUsersStore((state) => state.users);
  const roles = useAccessControlStore((state) => state.roles);

  const sessionUser = session?.user ?? null;
  const managedUser = useMemo(
    () => users.find((user) => user.id === sessionUser?.id) ?? null,
    [sessionUser?.id, users]
  );
  const role = managedUser?.role ?? sessionUser?.role ?? null;
  const roleRecord = useMemo(
    () => roles.find((entry) => entry.id === role) ?? null,
    [role, roles]
  );

  const access = useMemo(
    () =>
      resolveEffectiveAccess({
        role,
        roleRecord,
        userStatus: managedUser?.status ?? "active",
        allowPermissions:
          managedUser?.allowPermissions ?? sessionUser?.allowPermissions ?? [],
        denyPermissions:
          managedUser?.denyPermissions ?? sessionUser?.denyPermissions ?? [],
        dataScopes: managedUser?.dataScopes ?? sessionUser?.dataScopes ?? {},
        customScopes: managedUser?.customScopes ?? sessionUser?.customScopes ?? {},
      }),
    [
      role,
      roleRecord,
      managedUser?.status,
      managedUser?.allowPermissions,
      managedUser?.denyPermissions,
      managedUser?.dataScopes,
      managedUser?.customScopes,
      sessionUser?.allowPermissions,
      sessionUser?.denyPermissions,
      sessionUser?.dataScopes,
      sessionUser?.customScopes,
    ]
  );

  const actor = useMemo<ScopeActor | null>(() => {
    if (managedUser) {
      return {
        id: managedUser.id,
        fullName: managedUser.fullName,
        department: managedUser.department,
        teamLead: managedUser.teamLead,
      };
    }

    if (sessionUser) {
      return {
        id: sessionUser.id,
        fullName: sessionUser.fullName,
      };
    }

    return null;
  }, [managedUser, sessionUser]);

  const scopeContext = useMemo<ScopeContext>(
    () => ({
      actor,
      users: users.map((user) => ({
        id: user.id,
        fullName: user.fullName,
        department: user.department,
        teamLead: user.teamLead,
      })),
    }),
    [actor, users]
  );

  return { access, actor, scopeContext };
}

export function useScopedList<T>(
  items: readonly T[],
  module: DataScopeModule,
  toSubject: (item: T, context: ScopeContext) => ScopeSubject
): T[] {
  const { access, scopeContext } = useEffectiveAccess();

  return useMemo(
    () => filterByDataScope(items, module, toSubject, access, scopeContext),
    [access, items, module, scopeContext, toSubject]
  );
}

export function useScopedItem<T>(
  item: T | null | undefined,
  module: DataScopeModule,
  toSubject: (item: T, context: ScopeContext) => ScopeSubject
): T | undefined {
  const { access, scopeContext } = useEffectiveAccess();

  return useMemo(() => {
    if (!item) {
      return undefined;
    }

    return isSubjectInScope(access, module, toSubject(item, scopeContext), scopeContext)
      ? item
      : undefined;
  }, [access, item, module, scopeContext, toSubject]);
}

type AuditEventInput = {
  action: AccessAuditAction;
  targetType: "role" | "user";
  targetId: string;
  targetName: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  metadata?: Record<string, unknown>;
};

export function useAuditLogger(): (event: AuditEventInput) => void {
  const { session } = useSession();
  const { actor } = useEffectiveAccess();
  const recordAudit = useAccessControlStore((state) => state.recordAudit);

  return useCallback(
    (event) => {
      const impersonation = session?.impersonation;
      const sessionUser = session?.user;

      recordAudit({
        ...event,
        // During impersonation the signed session meta identifies the real actor.
        actorId: impersonation?.actorId ?? actor?.id ?? sessionUser?.id ?? "unknown",
        actorName:
          impersonation?.actorName ?? actor?.fullName ?? sessionUser?.fullName ?? "Unknown",
        before: event.before ?? null,
        after: event.after ?? null,
        metadata: impersonation
          ? {
              ...event.metadata,
              impersonationSessionId: impersonation.sessionId,
              onBehalfOf: {
                id: sessionUser?.id ?? impersonation.targetId,
                name: sessionUser?.fullName ?? impersonation.targetName,
                role: sessionUser?.role ?? impersonation.targetRole,
              },
            }
          : event.metadata,
      });
    },
    [actor, recordAudit, session]
  );
}
