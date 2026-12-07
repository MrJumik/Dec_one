/**
 * Shared secret resolution for actor/impersonation tokens.
 *
 * The secret must be explicitly configured in every environment. There is no
 * hardcoded fallback: a missing secret must fail closed instead of allowing an
 * attacker to sign arbitrary actor cookies.
 */
export function resolveSessionSecret(): string {
  const secret = process.env.AUTH_SESSION_SECRET?.trim();
  if (!secret) {
    throw new Error("AUTH_SESSION_SECRET is required");
  }

  return secret;
}
