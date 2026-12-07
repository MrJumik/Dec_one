import type { ManagedUser, UserFiltersState } from "@/features/users/types/user.types";

function hasActiveUserFilters(filters: UserFiltersState): boolean {
  return (
    filters.search.trim().length > 0 ||
    filters.department !== "all" ||
    filters.role !== "all" ||
    filters.status !== "all" ||
    filters.teamLead !== "all"
  );
}

function filterUsers(users: ManagedUser[], filters: UserFiltersState): ManagedUser[] {
  const query = filters.search.trim().toLowerCase();

  return users.filter((user) => {
    if (query) {
      const matchesSearch =
        user.fullName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.department.toLowerCase().includes(query) ||
        (user.teamLead?.toLowerCase().includes(query) ?? false);

      if (!matchesSearch) {
        return false;
      }
    }

    if (filters.department !== "all" && user.department !== filters.department) {
      return false;
    }

    if (filters.role !== "all" && user.role !== filters.role) {
      return false;
    }

    if (filters.status !== "all" && user.status !== filters.status) {
      return false;
    }

    if (filters.teamLead !== "all") {
      if (user.role !== "recruiter" || user.teamLead !== filters.teamLead) {
        return false;
      }
    }

    return true;
  });
}

export { filterUsers, hasActiveUserFilters };
