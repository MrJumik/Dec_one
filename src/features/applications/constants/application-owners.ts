import type { ApplicationOwner } from "@/features/applications/types/application.types";
import { MOCK_USER_ACCOUNTS } from "@/features/auth/constants/mock-users";

export const APPLICATION_OWNER_OPTIONS: ApplicationOwner[] = MOCK_USER_ACCOUNTS.map(
  (account) => ({
    id: account.user.id,
    name: account.user.fullName,
    initials: account.user.initials,
    avatarColor: account.user.avatarColor,
    role: account.user.role,
  })
);

export function findApplicationOwnerById(ownerId: string): ApplicationOwner | undefined {
  return APPLICATION_OWNER_OPTIONS.find((owner) => owner.id === ownerId);
}

export function findApplicationOwnerByName(name: string): ApplicationOwner | undefined {
  return APPLICATION_OWNER_OPTIONS.find((owner) => owner.name === name);
}
