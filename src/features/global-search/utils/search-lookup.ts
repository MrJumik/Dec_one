import type { SearchResultItem } from "@/features/global-search/types/search.types";
import { buildSearchIndex } from "@/features/global-search/services/search-index.service";
import { INITIAL_MOCK_POSITIONS } from "@/features/positions/utils/position-helpers";
import { INITIAL_DEPARTMENTS } from "@/features/positions/constants/mock-positions";
import { INITIAL_MOCK_TASKS } from "@/features/tasks/utils/task-helpers";

const FALLBACK_SEARCH_INDEX = buildSearchIndex({
  candidates: [],
  applications: [],
  positions: INITIAL_MOCK_POSITIONS,
  tasks: INITIAL_MOCK_TASKS,
  users: [],
  departments: INITIAL_DEPARTMENTS,
});

function findSearchResult(
  category: SearchResultItem["category"],
  entityId: string
): SearchResultItem | undefined {
  return FALLBACK_SEARCH_INDEX.find(
    (item) => item.category === category && item.entityId === entityId
  );
}

export { findSearchResult };
