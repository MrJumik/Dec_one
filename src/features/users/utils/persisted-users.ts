import { readStorageItem } from "@/lib/storage/local-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

import type { ManagedUser } from "@/features/users/types/user.types";

interface PersistedUsersState {
  state?: {
    users?: ManagedUser[];
  };
}

function readPersistedManagedUsers(): ManagedUser[] {
  const persisted = readStorageItem<PersistedUsersState>(STORAGE_KEYS.USERS, {});
  return persisted.state?.users ?? [];
}

function findPersistedManagedUser(userId: string): ManagedUser | undefined {
  return readPersistedManagedUsers().find((user) => user.id === userId);
}

export { findPersistedManagedUser, readPersistedManagedUsers };
