import { hasPermission } from "@/features/auth/utils/permission-helpers";
import type { Permission, Role } from "@/features/auth/types/auth.types";
import type { SearchCategoryId } from "@/features/global-search/types/search.types";

const SEARCH_CATEGORY_PERMISSIONS: Record<SearchCategoryId, Permission[]> = {
  candidates: ["view_candidates"],
  applications: ["view_candidates"],
  tasks: ["assign_tasks", "view_candidates"],
  positions: ["view_positions", "create_positions"],
  users: ["manage_users"],
  departments: ["create_positions", "manage_users"],
};

function canAccessSearchCategory(role: Role | null, category: SearchCategoryId): boolean {
  if (!role) {
    return false;
  }

  return SEARCH_CATEGORY_PERMISSIONS[category].some((permission) =>
    hasPermission(role, permission)
  );
}

export { canAccessSearchCategory };
