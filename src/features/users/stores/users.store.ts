import { create } from "zustand";
import { persist } from "zustand/middleware";

import { getDefaultPermissionsForRole } from "@/features/auth/constants/roles-permissions";
import {
  isProtectedRole,
  normalizeRoleId,
  type CustomScopeMap,
  type DataAccessScope,
  type DataScopeModule,
  type Permission,
  type PermissionDecision,
} from "@/features/auth/types/auth.types";
import { MOCK_MANAGED_USERS } from "@/features/users/constants/mock-users";
import type {
  CreateManagedUserInput,
  ManagedUser,
  UpdateManagedUserInput,
} from "@/features/users/types/user.types";
import {
  createManagedUserFromInput,
  resolveDepartment,
} from "@/features/users/utils/user-helpers";
import { resolveEffectiveAccess } from "@/lib/access-control/effective-permissions";
import { localUserAccessApi } from "@/features/users/services/local-user-access-api.service";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";

interface UsersStore {
  users: ManagedUser[];
  getUser: (id: string) => ManagedUser | undefined;
  addUser: (input: CreateManagedUserInput) => ManagedUser;
  updateUser: (id: string, input: UpdateManagedUserInput) => void;
  updateUserPermissions: (id: string, permissions: Permission[]) => void;
  updateUserPermissionDecision: (
    id: string,
    permission: Permission,
    decision: PermissionDecision
  ) => void;
  updateUserScope: (
    id: string,
    module: DataScopeModule,
    scope: DataAccessScope,
    custom?: CustomScopeMap[DataScopeModule]
  ) => void;
  resetUserScope: (id: string, module: DataScopeModule) => void;
  setUserBaseAccess: (id: string, baseIds: string[] | null) => void;
  deactivateUser: (id: string) => void;
}

type HydrateUserInput = Omit<ManagedUser, "permissions"> & {
  permissions?: Permission[];
};

function hydrateUser(user: HydrateUserInput): ManagedUser {
  const role = normalizeRoleId(user.role) ?? user.role;
  const roleDefaults = getDefaultPermissionsForRole(role);
  const legacyPermissions = user.permissions ?? [...roleDefaults];
  const defaultSet = new Set(roleDefaults);
  const protectedUser = isProtectedRole(role);

  return {
    ...user,
    role,
    permissions: protectedUser ? [...roleDefaults] : legacyPermissions,
    allowPermissions: protectedUser
      ? []
      : (user.allowPermissions ??
        legacyPermissions.filter((permission) => !defaultSet.has(permission))),
    denyPermissions: protectedUser ? [] : (user.denyPermissions ?? []),
    dataScopes: protectedUser ? {} : (user.dataScopes ?? {}),
    customScopes: protectedUser ? {} : (user.customScopes ?? {}),
  };
}

function withEffectivePermissions(user: ManagedUser): ManagedUser {
  const resolved = resolveEffectiveAccess({
    role: user.role,
    userStatus: user.status,
    allowPermissions: user.allowPermissions,
    denyPermissions: user.denyPermissions,
  });

  return { ...user, permissions: resolved.permissions };
}

function getInitialsFromName(firstName?: string, lastName?: string, fullName?: string): string {
  if (firstName && lastName) {
    const first = firstName.trim()[0]?.toUpperCase() ?? "";
    const last = lastName.trim()[0]?.toUpperCase() ?? "";
    return `${first}${last}` || "U";
  }

  if (!fullName) {
    return "U";
  }

  return fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export const useUsersStore = create<UsersStore>()(
  persist(
    (set, get) => ({
      users: MOCK_MANAGED_USERS.map((user) => hydrateUser(user)),

      getUser: (id) => get().users.find((user) => user.id === id),

      addUser: (input) => {
        if (isProtectedRole(input.role)) {
          throw new Error("Super Administrator cannot be created from the role editor.");
        }

        const user = createManagedUserFromInput(input);
        set((state) => ({
          users: [user, ...state.users],
        }));

        return user;
      },

      updateUser: (id, input) => {
        const current = get().getUser(id);
        if (!current) {
          return;
        }

        if (
          isProtectedRole(current.role) &&
          ((input.role !== undefined && input.role !== current.role) ||
            input.status === "inactive")
        ) {
          return;
        }

        if (input.role && isProtectedRole(input.role) && input.role !== current.role) {
          return;
        }

        set((state) => ({
          users: state.users.map((user) => {
            if (user.id !== id) {
              return user;
            }

            const nextRole = input.role ?? user.role;
            const roleChanged = input.role !== undefined && input.role !== user.role;
            const mergedInput: CreateManagedUserInput = {
              firstName: input.firstName ?? user.fullName.split(" ")[0] ?? "",
              lastName: input.lastName ?? user.fullName.split(" ").slice(1).join(" "),
              fullName: input.fullName?.trim() ?? user.fullName,
              email: input.email?.trim().toLowerCase() ?? user.email,
              phone: input.phone?.trim() ?? user.phone,
              role: nextRole,
              department: input.department ?? user.department,
              teamLead: nextRole === "recruiter" ? (input.teamLead ?? user.teamLead) : null,
              password: "",
            };

            return withEffectivePermissions({
              ...user,
              fullName: mergedInput.fullName,
              email: mergedInput.email,
              phone: mergedInput.phone,
              role: mergedInput.role,
              department: resolveDepartment(mergedInput),
              teamLead: mergedInput.teamLead,
              status: input.status ?? user.status,
              allowedBaseIds: input.allowedBaseIds ?? user.allowedBaseIds,
              initials: getInitialsFromName(input.firstName, input.lastName, mergedInput.fullName),
              ...(roleChanged
                ? {
                    allowPermissions: [],
                    denyPermissions: [],
                    dataScopes: {},
                    customScopes: {},
                  }
                : {}),
            });
          }),
        }));

        if (
          isLocalSqliteDriver() &&
          input.allowedBaseIds !== undefined &&
          !isProtectedRole(current.role)
        ) {
          void localUserAccessApi
            .setBaseAccess(id, [...input.allowedBaseIds])
            .catch((error) => console.error("[Users] Failed to persist base access:", error));
        }
      },

      updateUserPermissions: (id, permissions) => {
        if (isProtectedRole(get().getUser(id)?.role)) {
          return;
        }

        set((state) => ({
          users: state.users.map((user) =>
            user.id === id ? hydrateUser({ ...user, permissions }) : user
          ),
        }));
      },

      updateUserPermissionDecision: (id, permission, decision) => {
        if (isProtectedRole(get().getUser(id)?.role)) {
          return;
        }

        set((state) => ({
          users: state.users.map((user) => {
            if (user.id !== id) {
              return user;
            }

            const allowPermissions = (user.allowPermissions ?? []).filter(
              (entry) => entry !== permission
            );
            const denyPermissions = (user.denyPermissions ?? []).filter(
              (entry) => entry !== permission
            );

            if (decision === "allow") {
              allowPermissions.push(permission);
            }
            if (decision === "deny") {
              denyPermissions.push(permission);
            }

            return withEffectivePermissions({ ...user, allowPermissions, denyPermissions });
          }),
        }));
      },

      updateUserScope: (id, module, scope, custom) => {
        if (isProtectedRole(get().getUser(id)?.role)) {
          return;
        }

        set((state) => ({
          users: state.users.map((user) => {
            if (user.id !== id) {
              return user;
            }

            const nextCustomScopes: CustomScopeMap = { ...(user.customScopes ?? {}) };
            if (scope === "custom") {
              nextCustomScopes[module] =
                custom ?? nextCustomScopes[module] ?? { userIds: [], departmentIds: [] };
            } else {
              delete nextCustomScopes[module];
            }

            return {
              ...user,
              dataScopes: { ...(user.dataScopes ?? {}), [module]: scope },
              customScopes: nextCustomScopes,
            };
          }),
        }));
      },

      resetUserScope: (id, module) => {
        if (isProtectedRole(get().getUser(id)?.role)) {
          return;
        }

        set((state) => ({
          users: state.users.map((user) => {
            if (user.id !== id) {
              return user;
            }

            const dataScopes = { ...(user.dataScopes ?? {}) };
            const customScopes = { ...(user.customScopes ?? {}) };
            delete dataScopes[module];
            delete customScopes[module];

            return { ...user, dataScopes, customScopes };
          }),
        }));
      },

      setUserBaseAccess: (id, baseIds) => {
        if (isProtectedRole(get().getUser(id)?.role)) {
          return;
        }

        set((state) => ({
          users: state.users.map((user) =>
            user.id === id
              ? { ...user, allowedBaseIds: baseIds ? [...baseIds] : undefined }
              : user
          ),
        }));

        if (isLocalSqliteDriver()) {
          void localUserAccessApi
            .setBaseAccess(id, baseIds ? [...baseIds] : null)
            .catch((error) => console.error("[Users] Failed to persist base access:", error));
        }
      },

      deactivateUser: (id) => {
        if (isProtectedRole(get().getUser(id)?.role)) {
          return;
        }

        set((state) => ({
          users: state.users.map((user) =>
            user.id === id ? withEffectivePermissions({ ...user, status: "inactive" }) : user
          ),
        }));
      },
    }),
    {
      name: STORAGE_KEYS.USERS,
      storage: clientPersistStorage,
      skipHydration: true,
      version: 4,
      migrate: (persisted) => {
        const state = persisted as { users?: ManagedUser[] };
        const users = (state.users ?? [])
          .map((user) => ({ ...user, role: normalizeRoleId(user.role) ?? user.role }))
          .map(hydrateUser);
        const existingIds = new Set(users.map((user) => user.id));
        const missing = MOCK_MANAGED_USERS.filter((user) => !existingIds.has(user.id)).map(
          (user) => hydrateUser(user)
        );

        return { users: [...users, ...missing] };
      },
      partialize: (state) => ({ users: state.users }),
    }
  )
);
