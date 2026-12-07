"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { DataScopeEditor } from "@/components/shared/data-scope-editor";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  isProtectedRole,
  type AccessRole,
  type CustomScopeMap,
  type DataAccessScope,
  type DataScopeModule,
  type Permission,
} from "@/features/auth/types/auth.types";
import { DEPARTMENT_OPTIONS } from "@/features/users/constants/mock-users";
import { useUsersStore } from "@/features/users/stores/users.store";
import { ACCESS_MODULES } from "@/lib/access-control/modules";
import { useEffectiveAccess } from "@/lib/access-control/hooks";
import {
  useAccessControlStore,
  type CreateRoleInput,
} from "@/lib/access-control/store";

interface RoleEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role?: AccessRole | null;
}

interface RoleDraft {
  name: string;
  description: string;
  permissions: Permission[];
  dataScopes: Partial<Record<DataScopeModule, DataAccessScope>>;
  customScopes: CustomScopeMap;
}

function emptyDraft(): RoleDraft {
  return {
    name: "",
    description: "",
    permissions: [],
    dataScopes: {
      candidates: "own",
      applications: "own",
      positions: "team",
      tasks: "own",
    },
    customScopes: {},
  };
}

function draftFromRole(role: AccessRole): RoleDraft {
  return {
    name: role.name,
    description: role.description,
    permissions: [...role.permissions],
    dataScopes: { ...role.dataScopes },
    customScopes: { ...role.customScopes },
  };
}

function RoleEditorDialog({ open, onOpenChange, role }: RoleEditorDialogProps) {
  const t = useTranslations("superAdmin.rolesPage.editor");
  const tPermissions = useTranslations("auth.permissions");
  const tPermissionDescriptions = useTranslations("auth.permissionDescriptions");
  const tModules = useTranslations("accessControl.modules");
  const tCommon = useTranslations("common.actions");

  const [draft, setDraft] = useState<RoleDraft>(() => (role ? draftFromRole(role) : emptyDraft()));
  const createRole = useAccessControlStore((state) => state.createRole);
  const updateRole = useAccessControlStore((state) => state.updateRole);
  const users = useUsersStore((state) => state.users);
  const { actor } = useEffectiveAccess();

  useEffect(() => {
    if (open) {
      setDraft(role ? draftFromRole(role) : emptyDraft());
    }
  }, [open, role]);

  const togglePermission = (permission: Permission, enabled: boolean) => {
    setDraft((current) => ({
      ...current,
      permissions: enabled
        ? [...new Set([...current.permissions, permission])]
        : current.permissions.filter((entry) => entry !== permission),
    }));
  };

  const setModulePermissions = (permissions: Permission[], enabled: boolean) => {
    setDraft((current) => {
      const next = new Set(current.permissions);
      for (const permission of permissions) {
        if (enabled) {
          next.add(permission);
        } else {
          next.delete(permission);
        }
      }
      return { ...current, permissions: [...next] };
    });
  };

  const handleScopeChange = (
    module: DataScopeModule,
    scope: DataAccessScope,
    custom?: CustomScopeMap[DataScopeModule]
  ) => {
    setDraft((current) => {
      const nextCustomScopes: CustomScopeMap = { ...current.customScopes };
      if (scope === "custom") {
        nextCustomScopes[module] = custom ?? { userIds: [], departmentIds: [] };
      } else {
        delete nextCustomScopes[module];
      }

      return {
        ...current,
        dataScopes: { ...current.dataScopes, [module]: scope },
        customScopes: nextCustomScopes,
      };
    });
  };

  const handleSave = () => {
    if (role?.protected || isProtectedRole(role?.id)) {
      onOpenChange(false);
      return;
    }

    if (!draft.name.trim()) {
      toast.error(t("validation.nameRequired"));
      return;
    }

    const input: CreateRoleInput = {
      name: draft.name.trim(),
      description: draft.description.trim(),
      permissions: draft.permissions,
      dataScopes: draft.dataScopes,
      customScopes: draft.customScopes,
    };
    const auditActor = {
      id: actor?.id ?? "unknown",
      fullName: actor?.fullName ?? "Unknown",
    };

    if (role) {
      updateRole(role.id, input, auditActor);
      toast.success(t("updated"));
    } else {
      createRole(input, auditActor);
      toast.success(t("created"));
    }

    onOpenChange(false);
  };

  const userOptions = users.map((user) => ({ value: user.id, label: user.fullName }));
  const departmentOptions = DEPARTMENT_OPTIONS.map((department) => ({
    value: department,
    label: department,
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(90dvh,calc(100dvh-2rem))] max-h-[min(90dvh,calc(100dvh-2rem))] w-[calc(100%-2rem)] max-w-4xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 gap-1.5 border-b border-border/60 px-6 py-4 pr-12">
          <DialogTitle>{role ? t("editTitle") : t("createTitle")}</DialogTitle>
          <DialogDescription>{role ? t("editDescription") : t("createDescription")}</DialogDescription>
        </DialogHeader>

        <ScrollArea className="min-h-0 flex-1 overscroll-contain px-6 py-5">
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="role-name">{t("name")}</Label>
                <Input
                  id="role-name"
                  value={draft.name}
                  onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                  placeholder={t("namePlaceholder")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role-description">{t("description")}</Label>
                <Input
                  id="role-description"
                  value={draft.description}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, description: event.target.value }))
                  }
                  placeholder={t("descriptionPlaceholder")}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">{t("permissionsTitle")}</h3>
                <p className="text-xs text-muted-foreground">{t("permissionsDescription")}</p>
              </div>
              {ACCESS_MODULES.map((module) => {
                const allSelected = module.permissions.every((permission) =>
                  draft.permissions.includes(permission)
                );

                return (
                  <section key={module.id} className="rounded-xl border border-border/60 p-4">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h4 className="text-sm font-medium text-foreground">{tModules(module.id)}</h4>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setModulePermissions(module.permissions, !allSelected)}
                      >
                        {allSelected ? t("clearModule") : t("selectModule")}
                      </Button>
                    </div>
                    <div className="grid gap-2 md:grid-cols-2">
                      {module.permissions.map((permission) => (
                        <label
                          key={permission}
                          className="flex min-w-0 items-start gap-3 rounded-lg border border-border/50 bg-background/40 px-3 py-2.5"
                        >
                          <Checkbox
                            className="mt-0.5"
                            checked={draft.permissions.includes(permission)}
                            onCheckedChange={(checked) =>
                              togglePermission(permission, checked === true)
                            }
                          />
                          <span className="min-w-0 space-y-0.5">
                            <span className="block text-sm break-words text-foreground">
                              {tPermissions(permission)}
                            </span>
                            <span className="block text-xs break-words text-muted-foreground">
                              {tPermissionDescriptions(permission)}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>

            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">{t("scopesTitle")}</h3>
                <p className="text-xs text-muted-foreground">{t("scopesDescription")}</p>
              </div>
              <DataScopeEditor
                scopes={draft.dataScopes}
                customScopes={draft.customScopes}
                userOptions={userOptions}
                departmentOptions={departmentOptions}
                onChange={handleScopeChange}
              />
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="mx-0 mb-0 shrink-0 rounded-b-none border-t border-border/60 bg-card px-6 py-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {tCommon("cancel")}
          </Button>
          <Button type="button" onClick={handleSave}>
            {tCommon("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { RoleEditorDialog };
