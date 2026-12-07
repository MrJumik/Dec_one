"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ConfirmationModal } from "@/components/shared/confirmation-modal";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CreateUserDrawer } from "@/features/users/components/create-user-drawer";
import { UserDrawer } from "@/features/users/components/user-drawer";
import { UsersFilters } from "@/features/users/components/users-filters";
import { UsersHeader } from "@/features/users/components/users-header";
import { UsersTable } from "@/features/users/components/users-table";
import { useUsersStore } from "@/features/users/stores/users.store";
import type { CreateManagedUserInput, ManagedUser, UpdateManagedUserInput } from "@/features/users/types/user.types";
import {
  DEFAULT_USER_FILTERS,
  type UserFiltersState,
} from "@/features/users/types/user.types";
import { filterUsers } from "@/features/users/utils/filter-users";
import { UsersManagementGuard } from "@/features/users/guards/users-management-guard";
import { localUserCredentialsApi } from "@/features/users/services/local-user-credentials-api.service";
import { useAuditLogger } from "@/lib/access-control/hooks";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";
import { fadeIn } from "@/lib/motion/presets";

const PAGE_SIZE = 10;

type PendingAction =
  | { type: "deactivate"; user: ManagedUser }
  | { type: "reset-password"; user: ManagedUser };

function UsersPage() {
  const t = useTranslations("users");
  const prefersReducedMotion = useReducedMotion();

  const users = useUsersStore((state) => state.users);
  const addUser = useUsersStore((state) => state.addUser);
  const updateUser = useUsersStore((state) => state.updateUser);
  const deactivateUser = useUsersStore((state) => state.deactivateUser);
  const recordAudit = useAuditLogger();

  const [filters, setFilters] = useState<UserFiltersState>(DEFAULT_USER_FILTERS);
  const [page, setPage] = useState(1);
  const [createDrawerOpen, setCreateDrawerOpen] = useState(false);
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const filteredUsers = useMemo(
    () => filterUsers(users, filters),
    [filters, users]
  );

  useEffect(() => {
    setPage(1);
  }, [filters]);

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_USER_FILTERS);
  }, []);

  const handleCreateUser = useCallback(() => {
    setCreateDrawerOpen(true);
  }, []);

  const handleEditUser = useCallback((user: ManagedUser) => {
    setEditingUser(user);
    setEditDrawerOpen(true);
  }, []);

  const handleCreateSubmit = useCallback(
    async (input: CreateManagedUserInput) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const createdUser = addUser(input);

      if (isLocalSqliteDriver() && input.password) {
        try {
          await localUserCredentialsApi.setPassword(createdUser.id, input.password);
        } catch (error) {
          console.error("[Users] Failed to persist password:", error);
          toast.error(t("toast.passwordPersistenceFailed"));
          return;
        }
      }

      recordAudit({
        action: "user_role_assigned",
        targetType: "user",
        targetId: createdUser.id,
        targetName: createdUser.fullName,
        before: null,
        after: { role: createdUser.role },
      });
      toast.success(t("toast.invited", { name: input.fullName }));
    },
    [addUser, recordAudit, t]
  );

  const handleEditSubmit = useCallback(
    async (input: UpdateManagedUserInput) => {
      if (!editingUser) {
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 400));
      updateUser(editingUser.id, input);

      if (input.role && input.role !== editingUser.role) {
        recordAudit({
          action: "user_role_assigned",
          targetType: "user",
          targetId: editingUser.id,
          targetName: input.fullName ?? editingUser.fullName,
          before: { role: editingUser.role },
          after: { role: input.role },
        });
      }

      toast.success(t("toast.updated", { name: input.fullName ?? editingUser.fullName }));
    },
    [editingUser, recordAudit, updateUser, t]
  );

  const handleConfirmAction = useCallback(async () => {
    if (!pendingAction) {
      return;
    }

    setIsActionLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 350));

    if (pendingAction.type === "deactivate") {
      deactivateUser(pendingAction.user.id);
      toast.success(t("toast.deactivated", { name: pendingAction.user.fullName }));
    } else {
      toast.success(t("toast.passwordResetSent", { email: pendingAction.user.email }));
    }

    setIsActionLoading(false);
    setPendingAction(null);
  }, [deactivateUser, pendingAction, t]);

  return (
    <UsersManagementGuard>
    <TooltipProvider delay={200}>
      <motion.div
        className="space-y-6"
        initial={prefersReducedMotion ? false : "initial"}
        animate={prefersReducedMotion ? undefined : "animate"}
        variants={fadeIn}
      >
        <UsersHeader onCreateUser={handleCreateUser} />

        <UsersFilters
          filters={filters}
          onChange={setFilters}
          onClear={handleClearFilters}
        />

        <UsersTable
          users={filteredUsers}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          onClearFilters={handleClearFilters}
          onCreateUser={handleCreateUser}
          onEdit={handleEditUser}
          onDeactivate={(user) => setPendingAction({ type: "deactivate", user })}
          onResetPassword={(user) => setPendingAction({ type: "reset-password", user })}
        />

        <CreateUserDrawer
          open={createDrawerOpen}
          onOpenChange={setCreateDrawerOpen}
          onSubmit={handleCreateSubmit}
        />

        {editingUser ? (
          <UserDrawer
            open={editDrawerOpen}
            onOpenChange={setEditDrawerOpen}
            user={editingUser}
            onSubmit={handleEditSubmit}
          />
        ) : null}

        <ConfirmationModal
          open={pendingAction?.type === "deactivate"}
          onOpenChange={(open) => {
            if (!open) {
              setPendingAction(null);
            }
          }}
          title={t("dialogs.deactivate.title")}
          description={t("dialogs.deactivate.description", {
            name: pendingAction?.user.fullName ?? "",
          })}
          confirmLabel={t("dialogs.deactivate.confirm")}
          variant="destructive"
          isLoading={isActionLoading}
          onConfirm={() => void handleConfirmAction()}
        />

        <ConfirmationModal
          open={pendingAction?.type === "reset-password"}
          onOpenChange={(open) => {
            if (!open) {
              setPendingAction(null);
            }
          }}
          title={t("dialogs.resetPassword.title")}
          description={t("dialogs.resetPassword.description", {
            email: pendingAction?.user.email ?? "",
          })}
          confirmLabel={t("dialogs.resetPassword.confirm")}
          isLoading={isActionLoading}
          onConfirm={() => void handleConfirmAction()}
        />
      </motion.div>
    </TooltipProvider>
    </UsersManagementGuard>
  );
}

export { UsersPage };
