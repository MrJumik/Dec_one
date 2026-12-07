import {
  isProtectedRole,
  normalizeRoleId,
  type Role,
} from "@/features/auth/types/auth.types";

/**
 * Only explicitly lower-privilege system roles may be impersonated.
 * Admin, Super Administrator and any custom role are excluded so an
 * impersonation session can never become a privilege-escalation path.
 */
const IMPERSONATION_TARGET_ROLES = new Set<Role>([
  "team_lead",
  "recruiter",
  "hiring_manager",
]);

export function isImpersonationTargetRoleAllowed(role: Role | null | undefined): boolean {
  const normalized = normalizeRoleId(role ?? null);
  if (!normalized || isProtectedRole(normalized)) {
    return false;
  }

  return IMPERSONATION_TARGET_ROLES.has(normalized);
}
