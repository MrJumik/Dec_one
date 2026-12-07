import {
  ROLE_ACCESSIBLE_ROUTES,
  ROLE_NAVIGATION_ROUTES,
  ROLE_SETTINGS_ACCESS,
} from "@/features/auth/constants/navigation-access";
import type { Role } from "@/features/auth/types/auth.types";

function normalizeHref(href: string): string {
  const path = href.split("?")[0].split("#")[0];
  return path !== "/" && path.endsWith("/") ? path.slice(0, -1) : path;
}

function matchesAccessibleRoute(pathname: string, allowedRoute: string): boolean {
  const normalizedPath = normalizeHref(pathname);
  const normalizedAllowed = normalizeHref(allowedRoute);

  if (normalizedPath === normalizedAllowed) {
    return true;
  }

  return normalizedPath.startsWith(`${normalizedAllowed}/`);
}

function canAccessNavItem(role: Role | null, href: string): boolean {
  if (!role) {
    return false;
  }

  const normalizedHref = normalizeHref(href);
  return ROLE_NAVIGATION_ROUTES[role].includes(normalizedHref);
}

function canAccessRouteForRole(role: Role | null, pathname: string): boolean {
  if (!role) {
    return false;
  }

  return ROLE_ACCESSIBLE_ROUTES[role].some((allowedRoute) =>
    matchesAccessibleRoute(pathname, allowedRoute)
  );
}

function canAccessSettings(role: Role | null): boolean {
  if (!role) {
    return false;
  }

  return ROLE_SETTINGS_ACCESS.includes(role);
}

export { canAccessNavItem, canAccessRouteForRole, canAccessSettings, normalizeHref };
