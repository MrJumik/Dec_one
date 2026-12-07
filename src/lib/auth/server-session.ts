import { cookies } from "next/headers";

import type { Session } from "@/features/auth/types/auth.types";
import { resolveServerUser } from "@/lib/auth/server-user-catalog";
import {
  ACTOR_SESSION_COOKIE,
  readActorSessionToken,
} from "@/lib/auth/session-token";

/**
 * Resolves the browser session from the signed httpOnly actor cookie and the
 * server user catalog. Browser-readable cookies and localStorage are not an
 * authentication source; they only mirror this session for presentation.
 */
export async function readServerSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const actor = readActorSessionToken(cookieStore.get(ACTOR_SESSION_COOKIE)?.value);
  if (!actor) {
    return null;
  }

  const user = await resolveServerUser({ userId: actor.userId });
  if (!user || user.status !== "active") {
    return null;
  }

  return {
    user: user.authUser,
    accessToken: `server-token-${user.id}`,
    expiresAt: actor.expiresAt,
  };
}
