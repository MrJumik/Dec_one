export { AuthArchitectureProvider } from "./providers/auth-architecture-provider";

export { AuthenticationProvider, useAuth } from "./context/authentication-context";
export { PermissionProvider, usePermission, usePermissions } from "./context/permission-context";
export { RoleProvider, useRole } from "./context/role-context";
export { SessionProvider, useSession } from "./context/session-context";

export { AuthGuard, AuthGuardFallback } from "./guards/auth-guard";
export { PermissionGate } from "./guards/permission-gate";
export { PermissionGuard } from "./guards/permission-guard";
export { RoleGuard } from "./guards/role-guard";
export { RouteAccessGuard } from "./guards/route-access-guard";

export { useNavigationItems } from "./hooks/use-navigation-items";

export {
  ALL_PERMISSIONS,
  PERMISSIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  ROLES,
  isRole,
} from "./constants/roles-permissions";
export {
  PROTECTED_ROUTE_PREFIXES,
  PUBLIC_ROUTES,
  ROUTE_ACCESS_RULES,
} from "./constants/route-access";
export {
  ROLE_ACCESSIBLE_ROUTES,
  ROLE_NAVIGATION_ROUTES,
  ROLE_SETTINGS_ACCESS,
} from "./constants/navigation-access";
export { MOCK_SESSION, MOCK_SESSION_USER } from "./constants/mock-session";
export {
  MOCK_LOGIN_HINTS,
  MOCK_PASSWORD,
  MOCK_USER_ACCOUNTS,
} from "./constants/mock-users";

export { handleAuthMiddleware } from "./middleware/auth-middleware";

export type { AuthAdapter } from "./services/auth.service";
export { createAuthAdapter } from "./services/auth.service";

export { getDefaultRouteForRole } from "./utils/home-route";
export {
  canAccessRoute,
  canAccessRouteWithPermission,
  getRouteAccessRule,
  isPublicRoute,
} from "./utils/route-access";
export {
  canAccessNavItem,
  canAccessRouteForRole,
  canAccessSettings,
} from "./utils/navigation-access";
export { canAccessSearchCategory } from "./utils/search-access";
export {
  getPermissionsForRole,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
} from "./utils/permission-helpers";
export {
  isAuthenticatedSession,
  parseSessionCookie,
  SESSION_COOKIE_NAME,
} from "./utils/session-cookie";

export type {
  AuthCredentials,
  AuthState,
  Permission,
  PermissionDefinition,
  Role,
  RoleDefinition,
  Session,
  User,
} from "./types/auth.types";
export { PERMISSION_IDS, ROLE_IDS } from "./types/auth.types";

export { AccessDeniedPage } from "./components/access-denied-page";
export { LoginPage } from "./components/login-page";
export { LoginForm } from "./components/login-form";
export { LoginBrandPanel } from "./components/login-brand-panel";
