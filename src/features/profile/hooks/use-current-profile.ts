"use client";

import { useMemo } from "react";

import { useAuth } from "@/features/auth/context/authentication-context";
import type { Role } from "@/features/auth/types/auth.types";
import { useProfileStore } from "@/features/profile/stores/profile.store";
import { useUsersStore } from "@/features/users/stores/users.store";
import { splitFullName } from "@/features/users/utils/user-helpers";
import type { ProfileNotifications, ProfilePreferences } from "@/features/profile/types/profile.types";

interface CurrentProfileView {
  userId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  role: Role;
  avatarUrl: string | null;
  preferences: ProfilePreferences;
  notifications: ProfileNotifications;
}

function useCurrentProfile(): CurrentProfileView | null {
  const { user } = useAuth();
  const managedUser = useUsersStore((state) =>
    user ? state.users.find((entry) => entry.id === user.id) : undefined
  );
  const profile = useProfileStore((state) =>
    user ? state.profiles[user.id] : undefined
  );
  const getProfile = useProfileStore((state) => state.getProfile);

  return useMemo(() => {
    if (!user) {
      return null;
    }

    const resolvedProfile = profile ?? getProfile(user.id);
    const source = managedUser ?? {
      fullName: user.fullName,
      email: user.email,
      phone: "",
      department: "",
      role: user.role,
    };
    const { firstName, lastName } = splitFullName(source.fullName);

    return {
      userId: user.id,
      firstName,
      lastName,
      fullName: source.fullName,
      email: source.email,
      phone: source.phone,
      department: source.department,
      role: source.role,
      avatarUrl: resolvedProfile.avatarUrl,
      preferences: resolvedProfile.preferences,
      notifications: resolvedProfile.notifications,
    };
  }, [getProfile, managedUser, profile, user]);
}

export { useCurrentProfile };
