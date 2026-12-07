"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckIcon, ChevronDownIcon, PlusIcon, SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface EntitySelectOption {
  value: string;
  label: string;
  description?: string;
}

interface EntitySelectProps {
  label?: string;
  labelClassName?: string;
  value: string;
  options: EntitySelectOption[];
  onValueChange: (value: string) => void;
  onCreateClick?: () => void;
  createLabel?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  /** Use inline dropdown inside nested sheets (avoids portal z-index issues) */
  dropdownMode?: "popover" | "inline";
}

function EntitySelectDropdownPanel({
  search,
  onSearchChange,
  searchPlaceholder,
  filteredOptions,
  value,
  emptyMessage,
  onSelect,
  className,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  filteredOptions: EntitySelectOption[];
  value: string;
  emptyMessage: string;
  onSelect: (value: string) => void;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-border bg-popover shadow-lg",
        className
      )}
    >
      <div className="border-b border-border p-2">
        <div className="relative">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-8 rounded-lg pl-8 text-sm"
          />
        </div>
      </div>

      <div className="max-h-52 overflow-y-auto p-1">
        {filteredOptions.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">{emptyMessage}</p>
        ) : (
          filteredOptions.map((option) => {
            const isSelected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onSelect(option.value)}
                className={cn(
                  "flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-muted/60",
                  isSelected && "bg-primary/10"
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-foreground">{option.label}</span>
                  {option.description && (
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  )}
                </span>
                {isSelected && (
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                )}
              </button>
            );
          })
        )}
      </div>
    </motion.div>
  );
}

function EntitySelect({
  label,
  labelClassName,
  value,
  options,
  onValueChange,
  onCreateClick,
  createLabel,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  disabled = false,
  className,
  triggerClassName,
  contentClassName,
  dropdownMode = "popover",
}: EntitySelectProps) {
  const t = useTranslations("positions.entitySelect");
  const tCommon = useTranslations("common");
  const resolvedCreateLabel = createLabel ?? t("createNew");
  const resolvedPlaceholder = placeholder ?? t("selectPlaceholder");
  const resolvedSearchPlaceholder = searchPlaceholder ?? t("searchPlaceholder");
  const resolvedEmptyMessage = emptyMessage ?? tCommon("empty.noResults");
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectedLabel = options.find((o) => o.value === value)?.label;

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return options;
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(query) ||
        option.description?.toLowerCase().includes(query)
    );
  }, [options, search]);

  const handleSelect = (optionValue: string) => {
    onValueChange(optionValue);
    setOpen(false);
    setSearch("");
  };

  const handleCreate = () => {
    setOpen(false);
    setSearch("");
    onCreateClick?.();
  };

  useEffect(() => {
    if (dropdownMode !== "inline" || !open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownMode, open]);

  const triggerButton = (
    <Button
      type="button"
      variant="outline"
      role="combobox"
      aria-expanded={open}
      disabled={disabled}
      onClick={() => dropdownMode === "inline" && setOpen((v) => !v)}
      className={cn(
        "h-10 min-w-0 flex-1 justify-between rounded-xl font-normal",
        !selectedLabel && "text-muted-foreground",
        triggerClassName
      )}
    >
      <span className="truncate">{selectedLabel ?? resolvedPlaceholder}</span>
      <ChevronDownIcon className="size-4 shrink-0 opacity-50" aria-hidden />
    </Button>
  );

  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <Label className={cn("text-xs font-medium text-muted-foreground", labelClassName)}>
          {label}
        </Label>
      )}
      <div className="flex items-center gap-2">
        {dropdownMode === "inline" ? (
          <div ref={containerRef} className="relative min-w-0 flex-1">
            {triggerButton}
            {open && (
              <div className="absolute top-[calc(100%+4px)] right-0 left-0 z-[80]">
                <EntitySelectDropdownPanel
                  search={search}
                  onSearchChange={setSearch}
                  searchPlaceholder={resolvedSearchPlaceholder}
                  filteredOptions={filteredOptions}
                  value={value}
                  emptyMessage={resolvedEmptyMessage}
                  onSelect={handleSelect}
                  className={contentClassName}
                />
              </div>
            )}
          </div>
        ) : (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger render={triggerButton} />
            <PopoverContent
              className={cn("w-[var(--anchor-width)] p-0", contentClassName)}
              align="start"
            >
              <EntitySelectDropdownPanel
                search={search}
                onSearchChange={setSearch}
                searchPlaceholder={resolvedSearchPlaceholder}
                filteredOptions={filteredOptions}
                value={value}
                emptyMessage={resolvedEmptyMessage}
                onSelect={handleSelect}
              />
            </PopoverContent>
          </Popover>
        )}

        {onCreateClick && (
          <IconButton
            type="button"
            variant="outline"
            size="sm"
            aria-label={resolvedCreateLabel}
            className="size-10 shrink-0 rounded-xl border-border"
            onClick={handleCreate}
            disabled={disabled}
          >
            <PlusIcon className="size-4" />
          </IconButton>
        )}
      </div>
    </div>
  );
}

export { EntitySelect };
