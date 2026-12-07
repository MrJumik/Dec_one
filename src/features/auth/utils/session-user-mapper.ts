import type { User } from "@/features/auth/types/auth.types";
import type { ManagedUser } from "@/features/users/types/user.types";
import { resolveEffectiveAccess } from "@/lib/access-control/effective-permissions";

function sameStringArray(left?: readonly string[], right?: readonly string[]): boolean {
  const leftValues = left ?? [];
  const rightValues = right ?? [];

  return (
    leftValues.length === rightValues.length &&
    leftValues.every((value, index) => value === rightValues[index])
  );
}

function managedUserToAuthUser(managedUser: ManagedUser, avatarUrl?: string | null): User {
  const effective = resolveEffectiveAccess({
    role: managedUser.role,
    userStatus: managedUser.status,
    allowPermissions: managedUser.allowPermissions,
    denyPermissions: managedUser.denyPermissions,
  });

  return {
    id: managedUser.id,
    email: managedUser.email,
    fullName: managedUser.fullName,
    initials: managedUser.initials,
    role: managedUser.role,
    avatarColor: managedUser.avatarColor,
    avatarUrl: avatarUrl ?? undefined,
    allowPermissions: managedUser.allowPermissions ?? [],
    denyPermissions: managedUser.denyPermissions ?? [],
    effectivePermissions: effective.permissions,
    dataScopes: managedUser.dataScopes ?? {},
    customScopes: managedUser.customScopes ?? {},
  };
}

function authUsersEqual(left: User, right: User): boolean {
  return (
    left.id === right.id &&
    left.email === right.email &&
    left.fullName === right.fullName &&
    left.initials === right.initials &&
    left.role === right.role &&
    left.avatarColor === right.avatarColor &&
    left.avatarUrl === right.avatarUrl &&
    sameStringArray(left.allowPermissions, right.allowPermissions) &&
    sameStringArray(left.denyPermissions, right.denyPermissions) &&
    sameStringArray(left.effectivePermissions, right.effectivePermissions) &&
    JSON.stringify(left.dataScopes ?? {}) === JSON.stringify(right.dataScopes ?? {}) &&
    JSON.stringify(left.customScopes ?? {}) === JSON.stringify(right.customScopes ?? {})
  );
}

export { authUsersEqual, managedUserToAuthUser };
