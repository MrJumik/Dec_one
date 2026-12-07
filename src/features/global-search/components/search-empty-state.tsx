"use client";

import { motion, useReducedMotion } from "framer-motion";
import { SearchXIcon, SparklesIcon } from "lucide-react";

import { SUGGESTED_SEARCHES } from "@/features/global-search/constants/search.constants";
import { cn } from "@/lib/utils";

interface SearchEmptyStateProps {
  query: string;
  onSelectSuggestion?: (query: string) => void;
  className?: string;
}

function SearchEmptyState({ query, onSelectSuggestion, className }: SearchEmptyStateProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex flex-col items-center px-6 py-12 text-center", className)}
    >
      <div className="relative mb-4">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-muted/60 ring-1 ring-border/60">
          <SearchXIcon className="size-7 text-muted-foreground" aria-hidden />
        </div>
        <div className="absolute -top-1 -right-1 flex size-7 items-center justify-center rounded-full bg-primary/12 ring-2 ring-popover">
          <SparklesIcon className="size-3.5 text-primary" aria-hidden />
        </div>
      </div>

      <p className="text-base font-semibold text-foreground">No results for &ldquo;{query}&rdquo;</p>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Try a different name, role, department, or task keyword. Check spelling or browse
        suggested searches below.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {SUGGESTED_SEARCHES.slice(0, 3).map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => onSelectSuggestion?.(suggestion)}
            className="rounded-full border border-border/60 bg-muted/30 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:bg-primary/10 hover:text-foreground"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

export { SearchEmptyState };
