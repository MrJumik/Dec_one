import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  isProtectedRole,
  normalizeRoleId,
  type AccessAuditEvent,
  type AccessRole,
  type AccessRoleStatus,
  type CustomScopeMap,
  type DataAccessScope,
  type DataScopeModule,
  type Permission,
} from "@/features/auth/types/auth.types";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

import { DEFAULT_ROLES, normalizeRole } from "@/lib/access-control/defaults";

const MAX_AUDIT_EVENTS = 250;

export interface AuditActor {
  id: string;
  fullName: string;
}

export interface CreateRoleInput {
  name: string;
  description: string;
  permissions: Permission[];
  dataScopes: Partial<Record<DataScopeModule, DataAccessScope>>;
  customScopes: CustomScopeMap;
}

export type UpdateRoleInput = Partial<CreateRoleInput>;

interface AccessControlStore {
  roles: AccessRole[];
  auditEvents: AccessAuditEvent[];
  getRole: (id: string) => AccessRole | undefined;
  createRole: (input: CreateRoleInput, actor: AuditActor) => AccessRole;
  updateRole: (id: string, updates: UpdateRoleInput, actor: AuditActor) => AccessRole | undefined;
  duplicateRole: (id: string, actor: AuditActor) => AccessRole | undefined;
  setRoleStatus: (id: string, status: AccessRoleStatus, actor: AuditActor) => AccessRole | undefined;
  deleteRole: (id: string, actor: AuditActor) => boolean;
  recordAudit: (event: Omit<AccessAuditEvent, "id" | "createdAt">) => void;
  resetRolesToDefaults: (actor: AuditActor) => void;
}

function createId(prefix: string): string {
  const random =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return `${prefix}-${random}`;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "role";
}

function snapshotRole(role: AccessRole): Record<string, unknown> {
  return {
    id: role.id,
    name: role.name,
    description: role.description,
    status: role.status,
    permissions: role.permissions,
    dataScopes: role.dataScopes,
  };
}

function roleSnapshotForAudit(role: AccessRole | undefined): Record<string, unknown> | null {
  return role ? snapshotRole(role) : null;
}

function uniqueRoleId(name: string, roles: AccessRole[]): string {
  const base = slugify(name);
  if (!isProtectedRole(base) && !roles.some((role) => role.id === base)) {
    return base;
  }

  let suffix = 2;
  while (roles.some((role) => role.id === `${base}_${suffix}`)) {
    suffix += 1;
  }

  return `${base}_${suffix}`;
}

const useAccessControlStore = create<AccessControlStore>()(
  persist(
    (set, get) => {
      const appendAudit = (
        state: AccessControlStore,
        event: Omit<AccessAuditEvent, "id" | "createdAt">
      ): Pick<AccessControlStore, "auditEvents"> => ({
        auditEvents: [
          {
            ...event,
            id: createId("audit"),
            createdAt: new Date().toISOString(),
          },
          ...state.auditEvents,
        ].slice(0, MAX_AUDIT_EVENTS),
      });

      return {
        roles: DEFAULT_ROLES.map((role) => ({ ...role })),
        auditEvents: [],

        getRole: (id) => get().roles.find((role) => role.id === id),

        createRole: (input, actor) => {
          const now = new Date().toISOString();
          const role: AccessRole = {
            id: uniqueRoleId(input.name, get().roles),
            name: input.name.trim(),
            description: input.description.trim(),
            system: false,
            status: "active",
            permissions: [...input.permissions],
            dataScopes: { ...input.dataScopes },
            customScopes: { ...input.customScopes },
            createdAt: now,
            updatedAt: now,
          };

          set((state) => ({
            roles: [...state.roles, role],
            ...appendAudit(state, {
              actorId: actor.id,
              actorName: actor.fullName,
              action: "role_created",
              targetType: "role",
              targetId: role.id,
              targetName: role.name,
              before: null,
              after: snapshotRole(role),
            }),
          }));

          return role;
        },

        updateRole: (id, updates, actor) => {
          const current = get().roles.find((role) => role.id === id);
          if (!current || current.protected || isProtectedRole(current.id)) {
            return current;
          }

          const updated: AccessRole = {
            ...current,
            name: updates.name?.trim() ?? current.name,
            description: updates.description?.trim() ?? current.description,
            permissions: updates.permissions ? [...updates.permissions] : current.permissions,
            dataScopes: updates.dataScopes ? { ...updates.dataScopes } : current.dataScopes,
            customScopes: updates.customScopes ? { ...updates.customScopes } : current.customScopes,
            updatedAt: new Date().toISOString(),
          };

          set((state) => ({
            roles: state.roles.map((role) => (role.id === id ? updated : role)),
            ...appendAudit(state, {
              actorId: actor.id,
              actorName: actor.fullName,
              action: "role_updated",
              targetType: "role",
              targetId: updated.id,
              targetName: updated.name,
              before: snapshotRole(current),
              after: snapshotRole(updated),
            }),
          }));

          return updated;
        },

        duplicateRole: (id, actor) => {
          const source = get().roles.find((role) => role.id === id);
          if (!source || source.protected || isProtectedRole(source.id)) {
            return undefined;
          }

          const now = new Date().toISOString();
          const copy: AccessRole = {
            ...source,
            id: uniqueRoleId(`${source.name} copy`, get().roles),
            name: `${source.name} (copy)`,
            system: false,
            status: "active",
            permissions: [...source.permissions],
            dataScopes: { ...source.dataScopes },
            customScopes: { ...source.customScopes },
            createdAt: now,
            updatedAt: now,
          };

          set((state) => ({
            roles: [...state.roles, copy],
            ...appendAudit(state, {
              actorId: actor.id,
              actorName: actor.fullName,
              action: "role_duplicated",
              targetType: "role",
              targetId: copy.id,
              targetName: copy.name,
              before: roleSnapshotForAudit(source),
              after: snapshotRole(copy),
            }),
          }));

          return copy;
        },

        setRoleStatus: (id, status, actor) => {
          const current = get().roles.find((role) => role.id === id);
          if (
            !current ||
            current.status === status ||
            current.protected ||
            isProtectedRole(current.id)
          ) {
            return current;
          }

          const updated: AccessRole = {
            ...current,
            status,
            updatedAt: new Date().toISOString(),
          };

          set((state) => ({
            roles: state.roles.map((role) => (role.id === id ? updated : role)),
            ...appendAudit(state, {
              actorId: actor.id,
              actorName: actor.fullName,
              action: status === "active" ? "role_activated" : "role_deactivated",
              targetType: "role",
              targetId: updated.id,
              targetName: updated.name,
              before: snapshotRole(current),
              after: snapshotRole(updated),
            }),
          }));

          return updated;
        },

        deleteRole: (id, actor) => {
          const current = get().roles.find((role) => role.id === id);
          if (!current || current.system || current.protected || isProtectedRole(current.id)) {
            return false;
          }

          set((state) => ({
            roles: state.roles.filter((role) => role.id !== id),
            ...appendAudit(state, {
              actorId: actor.id,
              actorName: actor.fullName,
              action: "role_deleted",
              targetType: "role",
              targetId: current.id,
              targetName: current.name,
              before: snapshotRole(current),
              after: null,
            }),
          }));

          return true;
        },

        recordAudit: (event) => set((state) => appendAudit(state, event)),

        resetRolesToDefaults: (actor) => {
          const roles = DEFAULT_ROLES.map((role) => ({ ...role }));

          set((state) => ({
            roles,
            ...appendAudit(state, {
              actorId: actor.id,
              actorName: actor.fullName,
              action: "role_updated",
              targetType: "role",
              targetId: "system",
              targetName: "Role catalog",
              before: null,
              after: { roles: roles.map((role) => role.id) },
            }),
          }));
        },
      };
    },
    {
      name: STORAGE_KEYS.ACCESS_CONTROL,
      storage: clientPersistStorage,
      skipHydration: true,
      version: 4,
      migrate: (persistedState) => {
        const stored = persistedState as
          | Partial<Pick<AccessControlStore, "roles" | "auditEvents">>
          | undefined;

        return {
          roles: Array.isArray(stored?.roles)
            ? stored.roles
            : DEFAULT_ROLES.map((role) => ({ ...role })),
          auditEvents: Array.isArray(stored?.auditEvents) ? stored.auditEvents : [],
        };
      },
      partialize: (state) => ({
        roles: state.roles,
        auditEvents: state.auditEvents.slice(0, MAX_AUDIT_EVENTS),
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<AccessControlStore> | undefined;
        const storedRoles = (Array.isArray(persisted?.roles) ? persisted.roles : [])
          .map((role) => ({
            ...role,
            id: normalizeRoleId(role.id) ?? role.id,
          }))
          .filter(
            (role, index, all) => all.findIndex((entry) => entry.id === role.id) === index
          )
          .map(normalizeRole);
        const storedIds = new Set(storedRoles.map((role) => role.id));
        const mergedRoles = [
          ...storedRoles,
          ...DEFAULT_ROLES.filter((role) => !storedIds.has(role.id)).map((role) => ({
            ...role,
          })),
        ];

        return {
          ...currentState,
          ...persisted,
          roles: mergedRoles,
          auditEvents: Array.isArray(persisted?.auditEvents) ? persisted.auditEvents : [],
        } as AccessControlStore;
      },
    }
  )
);

export { useAccessControlStore };
export type { AccessControlStore };
