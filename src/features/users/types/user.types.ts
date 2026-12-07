import type {
  CustomScopeMap,
  DataAccessScope,
  DataScopeModule,
  Permission,
  Role,
} from "@/features/auth/types/auth.types";

export type ManagedUserStatus = "active" | "inactive" | "pending";

export interface ManagedUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  initials: string;
  avatarColor: string;
  role: Role;
  department: string;
  teamLead: string | null;
  status: ManagedUserStatus;
  lastLoginAt: string | null;
  /** Legacy effective list, kept for backward compatibility. */
  permissions: Permission[];
  allowPermissions?: Permission[];
  denyPermissions?: Permission[];
  dataScopes?: Partial<Record<DataScopeModule, DataAccessScope>>;
  customScopes?: CustomScopeMap;
  /** Explicit logical base access; undefined means unrestricted. */
  allowedBaseIds?: string[];
}

export interface UserLoginEvent {
  id: string;
  timestamp: string;
  ipAddress: string;
  device: string;
  location: string;
  success: boolean;
}

export interface UserActionEvent {
  id: string;
  timestamp: string;
  title: string;
  description: string;
}

export interface UserActivityData {
  loginHistory: UserLoginEvent[];
  recentActions: UserActionEvent[];
}

export type UserDetailTab = "profile" | "permissions" | "security" | "activity";

export interface UserFiltersState {
  search: string;
  department: string;
  role: string;
  status: string;
  teamLead: string;
}

export interface CreateManagedUserInput {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  department: string;
  teamLead: string | null;
  password: string;
}

export interface UpdateManagedUserInput extends Partial<Omit<CreateManagedUserInput, "password">> {
  status?: ManagedUserStatus;
  allowedBaseIds?: string[];
}

export const DEFAULT_USER_FILTERS: UserFiltersState = {
  search: "",
  department: "all",
  role: "all",
  status: "all",
  teamLead: "all",
};
