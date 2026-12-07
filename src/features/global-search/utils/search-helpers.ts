import {
  SEARCH_CATEGORY_CONFIG,
  SEARCH_CATEGORY_ORDER,
} from "@/features/global-search/constants/mock-search-data";
import type {
  GroupedSearchResults,
  SearchResultItem,
} from "@/features/global-search/types/search.types";

function groupSearchResults(items: SearchResultItem[]): GroupedSearchResults[] {
  return SEARCH_CATEGORY_ORDER.map((categoryId) => ({
    category: SEARCH_CATEGORY_CONFIG[categoryId],
    items: items.filter((item) => item.category === categoryId),
  })).filter((group) => group.items.length > 0);
}

function flattenGroupedResults(groups: GroupedSearchResults[]): SearchResultItem[] {
  return groups.flatMap((group) => group.items);
}

export { flattenGroupedResults, groupSearchResults };
