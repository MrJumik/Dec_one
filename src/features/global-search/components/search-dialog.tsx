"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { SUGGESTED_SEARCHES } from "@/features/global-search/constants/search.constants";
import { SearchEmptyState } from "@/features/global-search/components/search-empty-state";
import { SearchCategory, SearchResult } from "@/features/global-search/components/search-result";
import { SearchInput } from "@/features/global-search/components/search-input";
import {
  SearchSuggestions,
} from "@/features/global-search/components/search-suggestions";
import { useRecentSearches } from "@/features/global-search/hooks/use-recent-searches";
import { useSearchIndex } from "@/features/global-search/hooks/use-search-index";
import type { SearchResultItem } from "@/features/global-search/types/search.types";
import { useRole } from "@/features/auth/context/role-context";
import { canAccessSearchCategory } from "@/features/auth/utils/search-access";
import {
  flattenGroupedResults,
  groupSearchResults,
} from "@/features/global-search/utils/search-helpers";
import { SEARCH_NAVIGATION_DELAY_MS } from "@/features/global-search/constants/search.constants";
import { filterSearchResults, normalizeQuery } from "@/features/global-search/utils/search-query";
import { getSearchResultHref } from "@/features/global-search/utils/search-navigation";
import { staggerContainer, staggerItem } from "@/lib/motion/presets";

type SearchNavItem =
  | { type: "query"; value: string }
  | { type: "result"; item: SearchResultItem };

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const t = useTranslations("dialogs.search");
  const tCategories = useTranslations("commandCenter.search.categories");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { role } = useRole();
  const searchIndex = useSearchIndex();
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isNavigating, setIsNavigating] = useState(false);
  const { recentSearches, addRecentSearch, clearRecentSearches } = useRecentSearches();

  const trimmedQuery = normalizeQuery(query);
  const hasQuery = trimmedQuery.length > 0;

  const accessibleResults = useMemo(
    () => searchIndex.filter((item) => canAccessSearchCategory(role, item.category)),
    [role, searchIndex]
  );

  const filteredItems = useMemo(
    () => filterSearchResults(accessibleResults, query),
    [accessibleResults, query]
  );

  const groupedResults = useMemo(
    () => groupSearchResults(filteredItems),
    [filteredItems]
  );

  const flatResults = useMemo(
    () => flattenGroupedResults(groupedResults),
    [groupedResults]
  );

  const suggestionQueries = useMemo(
    () => [...recentSearches, ...SUGGESTED_SEARCHES],
    [recentSearches]
  );

  const suggestionCount = suggestionQueries.length;

  const navItems = useMemo((): SearchNavItem[] => {
    if (!hasQuery) return [];
    return flatResults.map((item) => ({ type: "result", item }));
  }, [flatResults, hasQuery]);

  const handleSelectResult = useCallback(
    (item: SearchResultItem) => {
      if (isNavigating) return;

      if (trimmedQuery) addRecentSearch(trimmedQuery);

      setIsNavigating(true);
      onOpenChange(false);

      const href = getSearchResultHref(item);
      const delay = prefersReducedMotion ? 0 : SEARCH_NAVIGATION_DELAY_MS;

      window.setTimeout(() => {
        router.push(href);
        setIsNavigating(false);
      }, delay);
    },
    [
      addRecentSearch,
      isNavigating,
      onOpenChange,
      prefersReducedMotion,
      router,
      trimmedQuery,
    ]
  );

  const handleSelectQuery = useCallback((value: string) => {
    setQuery(value);
    setSelectedIndex(0);
  }, []);

  const scrollSelectedIntoView = useCallback((index: number) => {
    const element = listRef.current?.querySelector(`[data-search-index="${index}"]`);
    element?.scrollIntoView({ block: "nearest" });
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (!hasQuery) {
        const maxIndex = suggestionCount - 1;
        if (maxIndex < 0) return;

        if (event.key === "ArrowDown") {
          event.preventDefault();
          setSelectedIndex((current) => {
            const next = Math.min(current + 1, maxIndex);
            scrollSelectedIntoView(next);
            return next;
          });
        }

        if (event.key === "ArrowUp") {
          event.preventDefault();
          setSelectedIndex((current) => {
            const next = Math.max(current - 1, 0);
            scrollSelectedIntoView(next);
            return next;
          });
        }

        if (event.key === "Enter") {
          event.preventDefault();
          const suggestion = suggestionQueries[selectedIndex];
          if (suggestion) handleSelectQuery(suggestion);
        }

        return;
      }

      if (navItems.length === 0) return;

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedIndex((current) => {
          const next = Math.min(current + 1, navItems.length - 1);
          scrollSelectedIntoView(next);
          return next;
        });
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedIndex((current) => {
          const next = Math.max(current - 1, 0);
          scrollSelectedIntoView(next);
          return next;
        });
      }

      if (event.key === "Enter") {
        event.preventDefault();
        const selected = navItems[selectedIndex];
        if (selected?.type === "result") handleSelectResult(selected.item);
      }
    },
    [
      handleSelectQuery,
      handleSelectResult,
      hasQuery,
      navItems,
      scrollSelectedIntoView,
      selectedIndex,
      suggestionCount,
      suggestionQueries,
    ]
  );

  useEffect(() => {
    if (!open) {
      setQuery("");
      setSelectedIndex(0);
      setIsNavigating(false);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  let runningIndex = -1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden border-border/80 bg-popover/95 p-0 shadow-2xl backdrop-blur-xl sm:max-w-[640px] data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0"
      >
        <motion.div
          animate={
            isNavigating && !prefersReducedMotion
              ? { opacity: 0.85, scale: 0.985 }
              : { opacity: 1, scale: 1 }
          }
          transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
          className="flex flex-col"
        >
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <DialogDescription className="sr-only">{t("description")}</DialogDescription>

        <SearchInput
          variant="dialog"
          value={query}
          onValueChange={setQuery}
          onKeyDown={handleKeyDown}
          autoFocus
        />

        <div
          ref={listRef}
          role="listbox"
          aria-label={tCommon("empty.noResults")}
          className="max-h-[min(420px,calc(100vh-200px))] overflow-y-auto overscroll-contain"
        >
          <AnimatePresence mode="wait">
            {!hasQuery ? (
              <motion.div
                key="suggestions"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
              >
                <SearchSuggestions
                  recentSearches={recentSearches}
                  selectedIndex={selectedIndex}
                  onSelectQuery={handleSelectQuery}
                  onHover={setSelectedIndex}
                  onClearRecent={clearRecentSearches}
                />
              </motion.div>
            ) : flatResults.length === 0 ? (
              <motion.div
                key="empty"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
              >
                <SearchEmptyState query={query.trim()} onSelectSuggestion={handleSelectQuery} />
              </motion.div>
            ) : (
              <motion.div
                key="results"
                variants={staggerContainer}
                initial={prefersReducedMotion ? false : "initial"}
                animate={prefersReducedMotion ? undefined : "animate"}
                className="space-y-1 px-2 py-2"
              >
                {groupedResults.map((group) => (
                  <div key={group.category.id}>
                    <SearchCategory label={tCategories(group.category.labelKey)} />
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        runningIndex += 1;
                        const itemIndex = runningIndex;

                        return (
                          <motion.div
                            key={item.id}
                            data-search-index={itemIndex}
                            variants={staggerItem}
                          >
                            <SearchResult
                              item={item}
                              query={query}
                              selected={selectedIndex === itemIndex}
                              onSelect={handleSelectResult}
                              onHover={() => setSelectedIndex(itemIndex)}
                            />
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-4 py-2.5 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-border bg-background px-1 py-0.5">↑</kbd>
              <kbd className="rounded border border-border bg-background px-1 py-0.5">↓</kbd>
              {t("navigate")}
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5">Enter</kbd>
              {t("select")}
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-border bg-background px-1.5 py-0.5">Esc</kbd>
            {t("close")}
          </span>
        </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}

export { SearchDialog };
