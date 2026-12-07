"use client";

import { Badge } from "@/components/ui/badge";
import { HighlightedText } from "@/features/global-search/components/highlighted-text";
import { SEARCH_CATEGORY_CONFIG } from "@/features/global-search/constants/mock-search-data";
import type { SearchResultItem } from "@/features/global-search/types/search.types";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface SearchCategoryProps {
  label: string;
  className?: string;
}

function SearchCategory({ label, className }: SearchCategoryProps) {
  return (
    <p
      className={cn(
        "px-3 pt-3 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase",
        className
      )}
    >
      {label}
    </p>
  );
}

interface SearchResultProps {
  item: SearchResultItem;
  query: string;
  selected?: boolean;
  onSelect?: (item: SearchResultItem) => void;
  onHover?: () => void;
}

function SearchResult({
  item,
  query,
  selected = false,
  onSelect,
  onHover,
}: SearchResultProps) {
  const t = useTranslations("commandCenter.search.categories");
  const config = SEARCH_CATEGORY_CONFIG[item.category];
  const Icon = config.icon;

  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={() => onSelect?.(item)}
      onMouseEnter={onHover}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors outline-none",
        selected ? "bg-primary/10 text-foreground" : "hover:bg-muted/50"
      )}
    >
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl",
          config.iconClassName
        )}
      >
        <Icon className="size-4" aria-hidden />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          <HighlightedText text={item.title} query={query} />
        </p>
        <p className="truncate text-xs text-muted-foreground">
          <HighlightedText text={item.subtitle} query={query} />
        </p>
      </div>

      <Badge variant={config.badgeVariant} size="sm" className="shrink-0">
        {t(config.labelKey)}
      </Badge>
    </button>
  );
}

export { SearchCategory, SearchResult };
