import {
  LEGACY_MOCK_USER_ACCOUNTS,
  MOCK_USER_ACCOUNTS,
  type MockUserAccount,
} from "@/features/auth/constants/mock-users";
import {
  normalizeRoleId,
  type Role,
  type User,
} from "@/features/auth/types/auth.types";
import { isImpersonationTargetRoleAllowed } from "@/features/auth/utils/impersonation-target";
import type { ManagedUser } from "@/features/users/types/user.types";
import { listLocalEntities } from "@/lib/local-db/app-state-db";
import { isLocalServerDriver } from "@/lib/local-db/driver";
import { verifyLocalUserPassword } from "@/lib/local-db/user-credentials-db";

export interface ServerUserRecord {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  status: "active" | "inactive";
  authUser: User;
}

type ServerAccount = MockUserAccount & { record: ServerUserRecord };

const accounts: ServerAccount[] = [...MOCK_USER_ACCOUNTS, ...LEGACY_MOCK_USER_ACCOUNTS].map(
  (account) => ({
    ...account,
    record: {
      id: account.user.id,
      email: account.email.toLowerCase(),
      fullName: account.user.fullName,
      role: normalizeRoleId(account.user.role) ?? account.user.role,
      status: "active" as const,
      authUser: {
        ...account.user,
        role: normalizeRoleId(account.user.role) ?? account.user.role,
      },
    },
  })
);

const recordsById = new Map<string, ServerUserRecord>();
for (const account of accounts) {
  if (!recordsById.has(account.record.id)) {
    recordsById.set(account.record.id, account.record);
  }
}

async function readLocalUsers(): Promise<ManagedUser[]> {
  if (!isLocalServerDriver()) return [];

  try {
    return await listLocalEntities<ManagedUser>("users");
  } catch (error) {
    console.error("[Auth] Could not read persisted users:", error);
    return [];
  }
}

function toServerUser(user: ManagedUser): ServerUserRecord {
  const role = normalizeRoleId(user.role) ?? user.role;

  return {
    id: user.id,
    email: user.email.trim().toLowerCase(),
    fullName: user.fullName,
    role,
    status: user.status === "inactive" ? "inactive" : "active",
    authUser: {
      id: user.id,
      email: user.email.trim().toLowerCase(),
      fullName: user.fullName,
      initials: user.initials,
      role,
      avatarColor: user.avatarColor,
      allowPermissions: user.allowPermissions,
      denyPermissions: user.denyPermissions,
      dataScopes: user.dataScopes,
      customScopes: user.customScopes,
      allowedBaseIds: user.allowedBaseIds,
    },
  };
}

/** Persisted local user records override the static catalog for role/base decisions. */
export async function resolveServerUser(input: {
  userId?: string;
  email?: string;
}): Promise<ServerUserRecord | null> {
  const localUsers = await readLocalUsers();
  const localById = new Map(localUsers.map((user) => [user.id, user]));
  const localByEmail = new Map(
    localUsers.map((user) => [user.email.trim().toLowerCase(), user])
  );

  if (input.userId) {
    const local = localById.get(input.userId);
    if (local) return toServerUser(local);
    return recordsById.get(input.userId) ?? null;
  }

  const email = input.email?.trim().toLowerCase();
  if (!email) {
    return null;
  }

  const local = localByEmail.get(email);
  if (local) return toServerUser(local);
  return accounts.find((account) => account.record.email === email)?.record ?? null;
}

export async function verifyServerCredentials(
  email: string,
  password: string
): Promise<ServerUserRecord | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const localUsers = await readLocalUsers();

  for (const user of localUsers) {
    if (user.email.trim().toLowerCase() !== normalizedEmail || user.status === "inactive") {
      continue;
    }
    if (await verifyLocalUserPassword(user.id, password)) {
      return toServerUser(user);
    }
  }

  const account = accounts.find(
    (entry) => entry.email.toLowerCase() === normalizedEmail && entry.password === password
  );

  if (!account) return null;
  return (await resolveServerUser({ userId: account.user.id })) ?? account.record;
}

export function isImpersonationTargetAllowed(target: ServerUserRecord): boolean {
  return target.status === "active" && isImpersonationTargetRoleAllowed(target.role);
}

/**
 * Active internal users for server-rendered admin pickers. Persisted records
 * override static accounts by id, and no credentials are ever returned.
 */
export async function listServerUsers(): Promise<ServerUserRecord[]> {
  const byId = new Map(recordsById);
  for (const user of await readLocalUsers()) {
    byId.set(user.id, toServerUser(user));
  }

  return [...byId.values()]
    .filter((user) => user.status === "active")
    .sort((left, right) => left.fullName.localeCompare(right.fullName));
}
