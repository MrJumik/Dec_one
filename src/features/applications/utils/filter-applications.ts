import type { Application } from "@/features/applications/types/application.types";
import type { ApplicationFiltersState } from "@/features/applications/types/application-filters.types";

export function filterApplications(
  applications: Application[],
  filters: ApplicationFiltersState
): Application[] {
  const query = filters.search.trim().toLowerCase();

  return applications.filter((application) => {
    if (query) {
      const haystack = [
        application.candidateName,
        application.candidateEmail,
        application.candidatePhone,
        application.positionTitle,
        application.department,
        application.owner?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(query)) {
        return false;
      }
    }

    if (filters.status !== "all" && application.status !== filters.status) {
      return false;
    }

    if (filters.source !== "all" && application.source !== filters.source) {
      return false;
    }

    if (filters.owner === "unassigned" && application.owner) {
      return false;
    }

    if (
      filters.owner !== "all" &&
      filters.owner !== "unassigned" &&
      application.owner?.id !== filters.owner
    ) {
      return false;
    }

    return true;
  });
}

export function hasActiveApplicationFilters(filters: ApplicationFiltersState): boolean {
  return (
    filters.search.trim() !== "" ||
    filters.status !== "all" ||
    filters.source !== "all" ||
    filters.owner !== "all"
  );
}
