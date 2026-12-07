import {
  PUBLIC_ROUTES,
  ROUTE_ACCESS_RULES,
  type RouteAccessRule,
} from "@/features/auth/constants/route-access";
import type { Permission, Role } from "@/features/auth/types/auth.types";
import {
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
} from "@/features/auth/utils/permission-helpers";

function normalizePathname(pathname: string): string {
  const path = pathname.split("?")[0].split("#")[0];
  return path !== "/" && path.endsWith("/") ? path.slice(0, -1) : path;
}

function matchRoutePattern(pathname: string, pattern: string): boolean {
  if (pattern.endsWith("/*")) {
    const base = pattern.slice(0, -2);
    return pathname === base || pathname.startsWith(`${base}/`);
  }

  return pathname === pattern;
}

function isPublicRoute(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return PUBLIC_ROUTES.some((route) => normalized === route);
}

function getRouteAccessRule(pathname: string): RouteAccessRule | null {
  const normalized = normalizePathname(pathname);

  const sortedRules = [...ROUTE_ACCESS_RULES].sort(
    (left, right) => right.path.length - left.path.length
  );

  return sortedRules.find((rule) => matchRoutePattern(normalized, rule.path)) ?? null;
}

function hasRequiredRoles(role: Role | null, roles: Role[] | undefined): boolean {
  if (!roles?.length) {
    return true;
  }

  if (!role) {
    return false;
  }

  return roles.includes(role);
}

function hasRequiredPermissions(
  role: Role | null,
  permissions: Permission[] | undefined,
  mode: "any" | "all" = "all"
): boolean {
  if (!permissions?.length) {
    return true;
  }

  if (!role) {
    return false;
  }

  return mode === "any"
    ? hasAnyPermission(role, permissions)
    : hasAllPermissions(role, permissions);
}

function canAccessRoute(role: Role | null, pathname: string): boolean {
  const rule = getRouteAccessRule(pathname);

  if (!rule) {
    return true;
  }

  const rolesAllowed = hasRequiredRoles(role, rule.roles);
  const permissionsAllowed = hasRequiredPermissions(
    role,
    rule.permissions,
    rule.permissionsMode
  );

  return rolesAllowed && permissionsAllowed;
}

function canAccessRouteWithPermission(
  role: Role | null,
  pathname: string,
  permission: Permission
): boolean {
  if (!canAccessRoute(role, pathname)) {
    return false;
  }

  if (!role) {
    return false;
  }

  return hasPermission(role, permission);
}

export {
  canAccessRoute,
  canAccessRouteWithPermission,
  getRouteAccessRule,
  isPublicRoute,
  matchRoutePattern,
  normalizePathname,
};
