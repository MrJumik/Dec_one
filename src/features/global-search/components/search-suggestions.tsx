"use client";

import { ClockIcon, SparklesIcon } from "lucide-react";

import { SUGGESTED_SEARCHES } from "@/features/global-search/constants/search.constants";
import { cn } from "@/lib/utils";

interface SearchSuggestionsProps {
  recentSearches: string[];
  selectedIndex: number;
  startIndex?: number;
  onSelectQuery: (query: string) => void;
  onHover?: (index: number) => void;
  onClearRecent?: () => void;
  className?: string;
}

function QueryChip({
  label,
  selected,
  index,
  onSelect,
  onHover,
}: {
  label: string;
  selected: boolean;
  index: number;
  onSelect: () => void;
  onHover: () => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      data-search-index={index}
      onClick={onSelect}
      onMouseEnter={onHover}
      className={cn(
        "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors outline-none",
        selected
          ? "border-primary/40 bg-primary/10 text-foreground"
          : "border-border/60 bg-muted/20 text-muted-foreground hover:border-border hover:bg-muted/40 hover:text-foreground"
      )}
    >
      {label}
    </button>
  );
}

function SearchSuggestions({
  recentSearches,
  selectedIndex,
  startIndex = 0,
  onSelectQuery,
  onHover,
  onClearRecent,
  className,
}: SearchSuggestionsProps) {
  let index = startIndex - 1;

  return (
    <div className={cn("space-y-5 px-2 py-2", className)}>
      {recentSearches.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between px-3">
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              <ClockIcon className="size-3.5" aria-hidden />
              Recent Searches
            </div>
            {onClearRecent && (
              <button
                type="button"
                onClick={onClearRecent}
                className="text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Clear
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2 px-3">
            {recentSearches.map((search) => {
              index += 1;
              const itemIndex = index;

              return (
                <QueryChip
                  key={search}
                  label={search}
                  selected={selectedIndex === itemIndex}
                  index={itemIndex}
                  onSelect={() => onSelectQuery(search)}
                  onHover={() => onHover?.(itemIndex)}
                />
              );
            })}
          </div>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-center gap-2 px-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          <SparklesIcon className="size-3.5" aria-hidden />
          Suggested Searches
        </div>
        <div className="flex flex-wrap gap-2 px-3">
          {SUGGESTED_SEARCHES.map((suggestion) => {
            index += 1;
            const itemIndex = index;

            return (
              <QueryChip
                key={suggestion}
                label={suggestion}
                selected={selectedIndex === itemIndex}
                index={itemIndex}
                onSelect={() => onSelectQuery(suggestion)}
                onHover={() => onHover?.(itemIndex)}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}

function getSuggestionItemCount(recentSearches: string[]): number {
  return recentSearches.length + SUGGESTED_SEARCHES.length;
}

export { getSuggestionItemCount, SearchSuggestions };
