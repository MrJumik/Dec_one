"use client";

import { useEffect, useState } from "react";
import { SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const GLOBAL_SEARCH_INPUT_ID = "global-search-input";

interface SearchInputProps {
  variant?: "trigger" | "dialog";
  value?: string;
  onValueChange?: (value: string) => void;
  onClick?: () => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  className?: string;
  autoFocus?: boolean;
}

function SearchInput({
  variant = "trigger",
  value,
  onValueChange,
  onClick,
  onKeyDown,
  className,
  autoFocus = false,
}: SearchInputProps) {
  const t = useTranslations("common");
  const [modKeyLabel, setModKeyLabel] = useState("⌘K");

  useEffect(() => {
    const isMac = /Mac|iPhone|iPad/i.test(navigator.platform);
    setModKeyLabel(isMac ? "⌘K" : "Ctrl K");
  }, []);

  if (variant === "trigger") {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "relative flex h-10 w-full min-w-0 items-center rounded-xl border border-border bg-card/60 px-3 text-left text-sm transition-all duration-200",
          "hover:border-border hover:bg-card/90 focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/15 focus-visible:outline-none",
          className
        )}
        aria-label={t("aria.globalSearch")}
      >
        <SearchIcon
          className="mr-2.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden
        />
        <span className="flex-1 truncate text-muted-foreground/80">
          {t("search.placeholder")}
        </span>
        <kbd className="hidden rounded-md border border-border bg-muted/50 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
          {modKeyLabel}
        </kbd>
      </button>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <SearchIcon
        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        id={GLOBAL_SEARCH_INPUT_ID}
        type="search"
        value={value}
        onChange={(event) => onValueChange?.(event.target.value)}
        onKeyDown={onKeyDown}
        autoFocus={autoFocus}
        placeholder={t("search.placeholder")}
        aria-label={t("search.label")}
        className="h-12 rounded-none border-0 border-b border-border/60 bg-transparent pl-11 pr-4 text-base shadow-none focus-visible:ring-0"
      />
    </div>
  );
}

export { GLOBAL_SEARCH_INPUT_ID, SearchInput };
