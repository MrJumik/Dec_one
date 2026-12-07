import { managedUserToAuthUser } from "@/features/auth/utils/session-user-mapper";
import type { AuthCredentials, Role, Session, User } from "@/features/auth/types/auth.types";
import { findPersistedManagedUser } from "@/features/users/utils/persisted-users";
import { isDemoMode } from "@/lib/demo/config";
import {
  DEMO_AUTH_ACCOUNTS,
  DEMO_PASSWORD as DEMO_SEED_PASSWORD,
} from "@/lib/demo/seeds/demo-users.seed";
import { readStorageItem } from "@/lib/storage/local-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

/** Empty when demo credentials are not explicitly configured. */
export const MOCK_PASSWORD = DEMO_SEED_PASSWORD;

export interface MockUserAccount {
  email: string;
  password: string;
  user: User;
}

const LEGACY_MOCK_USER_ACCOUNTS: MockUserAccount[] = [
  {
    email: "recruiter@december-one.io",
    password: MOCK_PASSWORD,
    user: {
      id: "user-jordan-lee",
      email: "recruiter@december-one.io",
      fullName: "Jordan Lee",
      initials: "JL",
      role: "recruiter",
      avatarColor: "bg-sky-500/15 text-sky-400",
    },
  },
  {
    email: "alex.morgan@december-one.io",
    password: MOCK_PASSWORD,
    user: {
      id: "user-alex-morgan",
      email: "alex.morgan@december-one.io",
      fullName: "Alex Morgan",
      initials: "AM",
      role: "team_lead",
      avatarColor: "bg-primary/15 text-primary",
    },
  },
  {
    email: "admin@december-one.io",
    password: MOCK_PASSWORD,
    user: {
      id: "user-sarah-chen",
      email: "admin@december-one.io",
      fullName: "Sarah Chen",
      initials: "SC",
      role: "admin",
      avatarColor: "bg-violet-500/15 text-violet-400",
    },
  },
];

export const MOCK_USER_ACCOUNTS: MockUserAccount[] = isDemoMode()
  ? DEMO_AUTH_ACCOUNTS
  : LEGACY_MOCK_USER_ACCOUNTS;

export const MOCK_LOGIN_HINTS = MOCK_USER_ACCOUNTS.map((account) => ({
  email: account.email,
  role: account.user.role,
}));

const SESSION_DURATION_MS = 1000 * 60 * 60 * 8;
const REMEMBER_ME_DURATION_MS = 1000 * 60 * 60 * 24 * 30;

function createMockSession(user: User, rememberMe = false): Session {
  const durationMs = rememberMe ? REMEMBER_ME_DURATION_MS : SESSION_DURATION_MS;

  return {
    user,
    accessToken: `mock-token-${user.id}`,
    expiresAt: new Date(Date.now() + durationMs).toISOString(),
  };
}

function findMockUserAccount(email: string): MockUserAccount | undefined {
  const normalizedEmail = email.trim().toLowerCase();
  return MOCK_USER_ACCOUNTS.find(
    (account) => account.email.toLowerCase() === normalizedEmail
  );
}

function resolveSessionUser(accountUser: User): User {
  const persistedUser = findPersistedManagedUser(accountUser.id);
  if (!persistedUser) {
    return accountUser;
  }

  const profileState = readStorageItem<{
    state?: { profiles?: Record<string, { avatarUrl?: string | null }> };
  }>(STORAGE_KEYS.PROFILES, {});

  const avatarUrl = profileState.state?.profiles?.[accountUser.id]?.avatarUrl ?? null;
  return managedUserToAuthUser(persistedUser, avatarUrl);
}

function authenticateMockUser(credentials: AuthCredentials): Session {
  const account = findMockUserAccount(credentials.email);

  if (!account || account.password !== credentials.password) {
    throw new Error("Invalid email or password.");
  }

  const user = resolveSessionUser(account.user);
  return createMockSession(user, credentials.rememberMe);
}

function getMockUserByRole(role: Role): User | undefined {
  return MOCK_USER_ACCOUNTS.find((account) => account.user.role === role)?.user;
}

export {
  LEGACY_MOCK_USER_ACCOUNTS,
  authenticateMockUser,
  createMockSession,
  findMockUserAccount,
  getMockUserByRole,
};
