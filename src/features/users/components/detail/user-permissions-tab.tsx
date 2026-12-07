"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { DataScopeEditor } from "@/components/shared/data-scope-editor";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CANDIDATE_BASES,
  normalizeCandidateBaseIds,
} from "@/features/candidates/constants/candidate-bases";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  isProtectedRole,
  type CustomScopeMap,
  type DataAccessScope,
  type DataScopeModule,
  type Permission,
  type PermissionDecision,
} from "@/features/auth/types/auth.types";
import { DEPARTMENT_OPTIONS } from "@/features/users/constants/mock-users";
import { useUsersStore } from "@/features/users/stores/users.store";
import type { ManagedUser } from "@/features/users/types/user.types";
import { ACCESS_MODULES } from "@/lib/access-control/modules";
import { defaultScopeForRole } from "@/lib/access-control/defaults";
import { resolveEffectiveAccess } from "@/lib/access-control/effective-permissions";
import { useAuditLogger } from "@/lib/access-control/hooks";
import { useAccessControlStore } from "@/lib/access-control/store";

const INHERIT = "inherit" as const;

interface UserPermissionsTabProps {
  user: ManagedUser;
}

function UserPermissionsTab({ user }: UserPermissionsTabProps) {
  const t = useTranslations("users.detail.permissions");
  const tPermissions = useTranslations("auth.permissions");
  const tPermissionDescriptions = useTranslations("auth.permissionDescriptions");
  const tModules = useTranslations("accessControl.modules");
  const tDecisions = useTranslations("accessControl.decisions");
  const protectedUser = isProtectedRole(user.role);

  const roles = useAccessControlStore((state) => state.roles);
  const users = useUsersStore((state) => state.users);
  const updateUserPermissionDecision = useUsersStore(
    (state) => state.updateUserPermissionDecision
  );
  const updateUserScope = useUsersStore((state) => state.updateUserScope);
  const resetUserScope = useUsersStore((state) => state.resetUserScope);
  const setUserBaseAccess = useUsersStore((state) => state.setUserBaseAccess);
  const recordAudit = useAuditLogger();
  const tBases = useTranslations("candidateBases");

  const roleRecord = useMemo(
    () => roles.find((role) => role.id === user.role) ?? null,
    [roles, user.role]
  );
  const rolePermissions = useMemo(
    () => new Set<Permission>(roleRecord?.permissions ?? []),
    [roleRecord]
  );
  const roleDefaults = useMemo(
    () => roleRecord?.dataScopes ?? defaultScopeForRole(user.role),
    [roleRecord, user.role]
  );

  const effective = useMemo(
    () =>
      resolveEffectiveAccess({
        role: user.role,
        roleRecord,
        userStatus: user.status,
        allowPermissions: user.allowPermissions,
        denyPermissions: user.denyPermissions,
        dataScopes: user.dataScopes,
        customScopes: user.customScopes,
      }),
    [roleRecord, user]
  );

  const decisionFor = (permission: Permission): PermissionDecision => {
    if (user.denyPermissions?.includes(permission)) {
      return "deny";
    }
    if (user.allowPermissions?.includes(permission) && !rolePermissions.has(permission)) {
      return "allow";
    }
    return "inherit";
  };

  const handleDecisionChange = (permission: Permission, next: PermissionDecision) => {
    if (protectedUser) {
      return;
    }

    const previous = decisionFor(permission);
    if (previous === next) {
      return;
    }

    updateUserPermissionDecision(user.id, permission, next);
    recordAudit({
      action: "user_overrides_updated",
      targetType: "user",
      targetId: user.id,
      targetName: user.fullName,
      before: { permission, decision: previous },
      after: { permission, decision: next },
    });
    toast.success(t("updated"), { description: tPermissions(permission) });
  };

  const handleScopeChange = (
    module: DataScopeModule,
    scope: DataAccessScope,
    custom?: CustomScopeMap[DataScopeModule]
  ) => {
    if (protectedUser) {
      return;
    }

    const previous = user.dataScopes?.[module] ?? null;

    updateUserScope(user.id, module, scope, custom);
    recordAudit({
      action: "user_scope_updated",
      targetType: "user",
      targetId: user.id,
      targetName: user.fullName,
      before: { module, scope: previous },
      after: { module, scope, custom: custom ?? null },
    });
    toast.success(t("scopeUpdated"), { description: tModules(module) });
  };

  const handleScopeReset = (module: DataScopeModule) => {
    if (protectedUser) {
      return;
    }

    const previous = user.dataScopes?.[module] ?? null;

    resetUserScope(user.id, module);
    recordAudit({
      action: "user_scope_updated",
      targetType: "user",
      targetId: user.id,
      targetName: user.fullName,
      before: { module, scope: previous },
      after: { module, scope: null },
    });
    toast.success(t("scopeUpdated"), { description: tModules(module) });
  };

  const handleBaseAccessChange = (baseIds: string[]) => {
    if (protectedUser) {
      return;
    }

    const previous = user.allowedBaseIds ?? null;
    const next = baseIds.length === CANDIDATE_BASES.length ? null : baseIds;
    setUserBaseAccess(user.id, next);
    recordAudit({
      action: "user_scope_updated",
      targetType: "user",
      targetId: user.id,
      targetName: user.fullName,
      before: { candidateBases: previous },
      after: { candidateBases: next },
    });
    toast.success(t("scopeUpdated"), { description: tBases("title") });
  };

  const userOptions = useMemo(
    () => users.map((entry) => ({ value: entry.id, label: entry.fullName })),
    [users]
  );
  const departmentOptions = useMemo(
    () => DEPARTMENT_OPTIONS.map((department) => ({ value: department, label: department })),
    []
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border/80 bg-card/60 backdrop-blur-sm">
        <div className="border-b border-border/80 px-6 py-5">
          <h3 className="text-lg font-semibold text-foreground">{t("title")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            {t("effectiveCount", { count: effective.permissions.length })}
          </p>
          {protectedUser ? (
            <p className="mt-2 text-xs text-muted-foreground">{t("protectedHint")}</p>
          ) : null}
        </div>

        <div className="divide-y divide-border/80">
          {ACCESS_MODULES.map((module) => (
            <section key={module.id} className="px-6 py-5">
              <h4 className="mb-3 text-sm font-semibold text-foreground">
                {tModules(module.id)}
              </h4>
              <ul className="space-y-2">
                {module.permissions.map((permission) => {
                  const decision = decisionFor(permission);
                  const label = tPermissions(permission);

                  return (
                    <li
                      key={permission}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/40 px-4 py-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-foreground">{label}</p>
                          {effective.permissionSet.has(permission) ? (
                            <Badge variant="success">{tDecisions("allow")}</Badge>
                          ) : null}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {tPermissionDescriptions(permission)}
                        </p>
                      </div>
                      <Select
                        value={decision}
                        disabled={protectedUser}
                        onValueChange={(value) =>
                          handleDecisionChange(permission, value as PermissionDecision)
                        }
                      >
                        <SelectTrigger className="h-9 w-[140px] rounded-lg" aria-label={label}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={INHERIT}>{tDecisions("inherit")}</SelectItem>
                          <SelectItem value="allow">{tDecisions("allow")}</SelectItem>
                          <SelectItem value="deny">{tDecisions("deny")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border/80 bg-card/60 backdrop-blur-sm">
        <div className="border-b border-border/80 px-6 py-5">
          <h3 className="text-lg font-semibold text-foreground">{t("scopesTitle")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("scopesDescription")}</p>
        </div>
        <div className={protectedUser ? "pointer-events-none px-6 py-5 opacity-60" : "px-6 py-5"}>
          <DataScopeEditor
            scopes={user.dataScopes ?? {}}
            customScopes={user.customScopes ?? {}}
            defaults={roleDefaults}
            includeInherit
            userOptions={userOptions}
            departmentOptions={departmentOptions}
            onChange={handleScopeChange}
            onReset={handleScopeReset}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border/80 bg-card/60 backdrop-blur-sm">
        <div className="border-b border-border/80 px-6 py-5">
          <h3 className="text-lg font-semibold text-foreground">{tBases("title")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{tBases("permissionsDescription")}</p>
        </div>
        <div className={protectedUser ? "pointer-events-none px-6 py-5 opacity-60" : "px-6 py-5"}>
          <div className="space-y-3">
            {CANDIDATE_BASES.map((base) => {
              const allowedBaseIds = normalizeCandidateBaseIds(user.allowedBaseIds);
              const checked = allowedBaseIds === null || allowedBaseIds.includes(base.id);

              return (
                <label
                  key={base.id}
                  className="flex items-start gap-3 rounded-xl border border-border/60 bg-background/40 px-4 py-3"
                >
                  <Checkbox
                    checked={checked}
                    disabled={protectedUser}
                    onCheckedChange={() => {
                      const selected = CANDIDATE_BASES.filter((entry) =>
                        entry.id === base.id
                          ? !checked
                          : allowedBaseIds === null || allowedBaseIds.includes(entry.id)
                      ).map((entry) => entry.id);
                      handleBaseAccessChange(selected);
                    }}
                  />
                  <span className="space-y-1">
                    <span className="block text-sm font-medium text-foreground">
                      {tBases(`names.${base.id}` as never)}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {tBases(`descriptions.${base.id}` as never)}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {user.allowedBaseIds === undefined ? (
            <p className="mt-3 text-xs text-muted-foreground">{tBases("allBases")}</p>
          ) : null}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">{t("hint")}</p>
    </div>
  );
}

export { UserPermissionsTab };
