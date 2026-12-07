import type { ImpersonationSessionMeta, Role } from "@/features/auth/types/auth.types";

export const ACTOR_SESSION_COOKIE = "december-one-auth-session";
export const IMPERSONATION_COOKIE = "december-one-impersonation";
export const IMPERSONATION_EXCHANGE_COOKIE = "december-one-impersonation-exchange";
export const IMPERSONATION_STORAGE_KEY = "december-one-impersonation-token";
export const IMPERSONATION_HEADER = "x-december-one-impersonation";

export interface ActorSessionPayload {
  userId: string;
  fullName: string;
  role: Role;
  expiresAt: string;
}

export interface ExchangeTokenPayload {
  tokenId: string;
  sessionId: string;
  expiresAt: string;
}

export type { ImpersonationSessionMeta };
