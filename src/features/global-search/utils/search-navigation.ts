import type { SearchCategoryId, SearchResultItem } from "@/features/global-search/types/search.types";
import { ROUTES } from "@/lib/constants/routes";

function getSearchResultHref(item: Pick<SearchResultItem, "category" | "entityId">): string {
  switch (item.category) {
    case "candidates":
      return ROUTES.CANDIDATE(item.entityId);
    case "applications":
      return ROUTES.APPLICATION(item.entityId);
    case "positions":
      return ROUTES.POSITION(item.entityId);
    case "tasks":
      return ROUTES.TASKS;
    case "users":
      return ROUTES.USER(item.entityId);
    case "departments":
      return ROUTES.DEPARTMENT(item.entityId);
    default: {
      const exhaustive: never = item.category;
      return exhaustive;
    }
  }
}

function getCategoryRouteLabel(category: SearchCategoryId): string {
  switch (category) {
    case "candidates":
      return "Candidate Profile";
    case "applications":
      return "Application";
    case "positions":
      return "Position";
    case "tasks":
      return "Tasks";
    case "users":
      return "User";
    case "departments":
      return "Department";
  }
}

export { getCategoryRouteLabel, getSearchResultHref };
