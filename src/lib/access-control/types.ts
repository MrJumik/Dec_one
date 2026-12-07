import type {
  AccessRole,
  CustomScopeMap,
  DataAccessScope,
  DataScopeModule,
  Permission,
  Role,
} from "@/features/auth/types/auth.types";

export interface ResolvedScope {
  mode: DataAccessScope;
  custom?: {
    userIds: string[];
    departmentIds: string[];
  };
}

export interface EffectiveAccess {
  role: Role | null;
  roleName: string;
  roleStatus: "active" | "inactive";
  permissions: Permission[];
  permissionSet: ReadonlySet<Permission>;
  scopes: Record<DataScopeModule, ResolvedScope>;
}

export interface AccessResolutionInput {
  role: Role | null;
  roleRecord?: AccessRole | null;
  userStatus?: "active" | "inactive" | "pending";
  allowPermissions?: Permission[];
  denyPermissions?: Permission[];
  dataScopes?: Partial<Record<DataScopeModule, DataAccessScope>>;
  customScopes?: CustomScopeMap;
}

export interface ScopeActor {
  id: string;
  fullName: string;
  department?: string | null;
  teamLead?: string | null;
}

export interface ScopeUser {
  id: string;
  fullName: string;
  department?: string | null;
  teamLead?: string | null;
}

export interface ScopeSubject {
  id?: string | null;
  ownerId?: string | null;
  ownerName?: string | null;
  ownerTeamLead?: string | null;
  department?: string | null;
  relatedNames?: string[];
}

export interface ScopeContext {
  actor: ScopeActor | null;
  users: ScopeUser[];
}
