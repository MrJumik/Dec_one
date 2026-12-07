import { buildUserAliasMap } from "@/features/analytics/utils/analytics-identity";
import { listServerUsers } from "@/lib/auth/server-user-catalog";
import { listLocalEntities } from "@/lib/local-db/app-state-db";
import { isLocalServerDriver } from "@/lib/local-db/driver";
import type { ManagedUser } from "@/features/users/types/user.types";

export interface AnalyticsIdentityCatalog {
  aliases: Map<string, string>;
  labels: Map<string, string>;
}

/** Loads canonical user IDs so legacy display names are not split into separate buckets. */
export async function loadAnalyticsIdentityCatalog(): Promise<AnalyticsIdentityCatalog> {
  const [serverUsers, localUsers] = await Promise.all([
    listServerUsers().catch(() => []),
    isLocalServerDriver()
      ? listLocalEntities<ManagedUser>("users").catch(() => [])
      : Promise.resolve([] as ManagedUser[]),
  ]);

  const users = [
    ...serverUsers.map((user) => ({ id: user.id, fullName: user.fullName })),
    ...localUsers
      .filter((user): user is ManagedUser & { id: string } => typeof user.id === "string")
      .map((user) => ({ id: user.id, fullName: user.fullName ?? user.email ?? "" })),
  ];

  return {
    aliases: buildUserAliasMap(users),
    labels: new Map(
      users
        .filter((user) => user.id && user.fullName)
        .map((user) => [user.id, user.fullName] as const)
    ),
  };
}
