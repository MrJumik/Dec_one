"use client";

import { useEffect } from "react";

import { useSession } from "@/features/auth/context/session-context";
import {
  authUsersEqual,
  managedUserToAuthUser,
} from "@/features/auth/utils/session-user-mapper";
import { useProfileStore } from "@/features/profile/stores/profile.store";
import { useUsersStore } from "@/features/users/stores/users.store";

function SessionUserSync() {
  const { session, setSession } = useSession();
  const users = useUsersStore((state) => state.users);
  const profiles = useProfileStore((state) => state.profiles);

  useEffect(() => {
    if (!session?.user?.id || session.impersonation) {
      return;
    }

    const managedUser = users.find((user) => user.id === session.user.id);
    if (!managedUser) {
      return;
    }

    const avatarUrl = profiles[session.user.id]?.avatarUrl ?? session.user.avatarUrl ?? null;
    const nextUser = managedUserToAuthUser(managedUser, avatarUrl);

    if (!authUsersEqual(session.user, nextUser)) {
      setSession({ ...session, user: nextUser });
    }
  }, [profiles, session, setSession, users]);

  return null;
}

export { SessionUserSync };
