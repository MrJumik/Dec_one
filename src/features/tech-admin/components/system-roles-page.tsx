"use client";

import { useState } from "react";
import { CopyIcon, PencilIcon, PlusIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RoleEditorDialog } from "@/features/tech-admin/components/role-editor-dialog";
import {
  DATA_SCOPE_MODULES,
  isProtectedRole,
  type AccessRole,
} from "@/features/auth/types/auth.types";
import { useUsersStore } from "@/features/users/stores/users.store";
import { ACCESS_MODULES } from "@/lib/access-control/modules";
import { useEffectiveAccess } from "@/lib/access-control/hooks";
import { useAccessControlStore } from "@/lib/access-control/store";
import { fadeIn } from "@/lib/motion/presets";
import { motion, useReducedMotion } from "framer-motion";

function SystemRolesPage() {
  const t = useTranslations("superAdmin.rolesPage");
  const tScopes = useTranslations("accessControl.scopes");
  const tModules = useTranslations("accessControl.modules");
  const prefersReducedMotion = useReducedMotion();

  const roles = useAccessControlStore((state) => state.roles);
  const duplicateRole = useAccessControlStore((state) => state.duplicateRole);
  const setRoleStatus = useAccessControlStore((state) => state.setRoleStatus);
  const deleteRole = useAccessControlStore((state) => state.deleteRole);
  const resetRolesToDefaults = useAccessControlStore((state) => state.resetRolesToDefaults);
  const users = useUsersStore((state) => state.users);
  const { actor } = useEffectiveAccess();

  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<AccessRole | null>(null);
  const [roleToDelete, setRoleToDelete] = useState<AccessRole | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const auditActor = {
    id: actor?.id ?? "unknown",
    fullName: actor?.fullName ?? "Unknown",
  };

  const openCreate = () => {
    setSelectedRole(null);
    setEditorOpen(true);
  };

  const openEdit = (role: AccessRole) => {
    setSelectedRole(role);
    setEditorOpen(true);
  };

  const handleDuplicate = (role: AccessRole) => {
    duplicateRole(role.id, auditActor);
    toast.success(t("toast.duplicated"), { description: role.name });
  };

  const handleStatus = (role: AccessRole) => {
    const nextStatus = role.status === "active" ? "inactive" : "active";
    setRoleStatus(role.id, nextStatus, auditActor);
    toast.success(
      nextStatus === "active" ? t("toast.activated") : t("toast.deactivated"),
      { description: role.name }
    );
  };

  const handleDelete = () => {
    if (!roleToDelete) {
      return;
    }

    const deleted = deleteRole(roleToDelete.id, auditActor);
    if (deleted) {
      toast.success(t("toast.deleted"), { description: roleToDelete.name });
    }
    setRoleToDelete(null);
  };

  const handleReset = () => {
    resetRolesToDefaults(auditActor);
    toast.success(t("toast.reset"));
    setResetOpen(false);
  };

  return (
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setResetOpen(true)}>
            <RotateCcwIcon className="size-4" aria-hidden />
            {t("resetDefaults")}
          </Button>
          <Button size="sm" onClick={openCreate}>
            <PlusIcon className="size-4" aria-hidden />
            {t("newRole")}
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {roles.map((role) => {
          const moduleIds = new Set(
            ACCESS_MODULES.filter((module) =>
              module.permissions.some((permission) => role.permissions.includes(permission))
            ).map((module) => module.id)
          );
          const assignedUsers = users.filter((user) => user.role === role.id).length;
          const protectedRole = role.protected === true || isProtectedRole(role.id);

          return (
            <section
              key={role.id}
              className="rounded-2xl border border-border/80 bg-card/80 p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-foreground">{role.name}</h2>
                    <Badge variant={role.system ? "secondary" : "outline"}>
                      {role.system ? t("systemRole") : t("customRole")}
                    </Badge>
                    {protectedRole ? (
                      <Badge variant="outline">{t("protectedRole")}</Badge>
                    ) : null}
                    <Badge variant={role.status === "active" ? "success" : "destructive"}>
                      {role.status === "active" ? t("active") : t("inactive")}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{role.description}</p>
                  {protectedRole ? (
                    <p className="text-xs text-muted-foreground">{t("protectedHint")}</p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {t("assignedUsers", { count: assignedUsers })} · {t("permissionsCount", { count: role.permissions.length })}
                  </p>
                </div>
                {protectedRole ? null : (
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(role)}>
                      <PencilIcon className="size-4" aria-hidden />
                      {t("edit")}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDuplicate(role)}>
                      <CopyIcon className="size-4" aria-hidden />
                      {t("duplicate")}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleStatus(role)}>
                      {role.status === "active" ? t("deactivate") : t("activate")}
                    </Button>
                    {role.system ? null : (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setRoleToDelete(role)}
                      >
                        <Trash2Icon className="size-4" aria-hidden />
                        {t("delete")}
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {[...moduleIds].map((moduleId) => (
                  <Badge key={moduleId} variant="outline">
                    {tModules(moduleId)}
                  </Badge>
                ))}
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {DATA_SCOPE_MODULES.map((module) => (
                  <div
                    key={module}
                    className="rounded-xl border border-border/60 bg-background/40 px-3 py-2.5"
                  >
                    <p className="text-xs text-muted-foreground">{tModules(module)}</p>
                    <p className="text-sm font-medium text-foreground">
                      {tScopes(role.dataScopes[module] ?? "own")}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <RoleEditorDialog open={editorOpen} onOpenChange={setEditorOpen} role={selectedRole} />

      <AlertDialog open={Boolean(roleToDelete)} onOpenChange={(open) => !open && setRoleToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteConfirm.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteConfirm.description", { name: roleToDelete?.name ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>{t("delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("resetConfirm.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("resetConfirm.description")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleReset}>{t("resetDefaults")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}

export { SystemRolesPage };
