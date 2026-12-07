import type { Role } from "@/features/auth/types/auth.types";
import { ROUTES } from "@/lib/constants/routes";

function getDefaultRouteForRole(role: Role | null | undefined): string {
  if (role === "super_admin") {
    return ROUTES.SYSTEM;
  }

  return ROUTES.DASHBOARD;
}

export { getDefaultRouteForRole };
