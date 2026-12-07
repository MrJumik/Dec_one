export { GlobalSearch, GlobalSearchIconButton } from "./components/global-search";
export { HighlightedText } from "./components/highlighted-text";
export { SearchDialog } from "./components/search-dialog";
export { SearchEmptyState } from "./components/search-empty-state";
export { SearchInput } from "./components/search-input";
export { SearchCategory, SearchResult } from "./components/search-result";
export { SearchSuggestions } from "./components/search-suggestions";
export { useRecentSearches } from "./hooks/use-recent-searches";
export { useSearchIndex } from "./hooks/use-search-index";
export { getSearchResultHref, getCategoryRouteLabel } from "./utils/search-navigation";
export type {
  GroupedSearchResults,
  SearchCategoryConfig,
  SearchCategoryId,
  SearchResultItem,
} from "./types/search.types";
