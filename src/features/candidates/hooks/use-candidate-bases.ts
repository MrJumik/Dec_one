"use client";

import { useMemo } from "react";

import { CANDIDATE_BASES, type CandidateBaseDefinition } from "@/features/candidates/constants/candidate-bases";
import { getAccessibleBaseIds } from "@/features/candidates/utils/candidate-access";
import { useSession } from "@/features/auth/context/session-context";
import { useUsersStore } from "@/features/users/stores/users.store";

export function useAccessibleBases(): CandidateBaseDefinition[] {
  const { session } = useSession();
  const users = useUsersStore((state) => state.users);

  return useMemo(() => {
    const managedUser = users.find((user) => user.id === session?.user.id);
    const accessible = getAccessibleBaseIds(session?.user, managedUser);
    if (accessible === null) return [...CANDIDATE_BASES];
    return CANDIDATE_BASES.filter((base) => accessible.includes(base.id));
  }, [session?.user, users]);
}

export function useAccessibleBaseIds(): string[] | null {
  const { session } = useSession();
  const users = useUsersStore((state) => state.users);

  return useMemo(() => {
    const managedUser = users.find((user) => user.id === session?.user.id);
    return getAccessibleBaseIds(session?.user, managedUser);
  }, [session?.user, users]);
}
