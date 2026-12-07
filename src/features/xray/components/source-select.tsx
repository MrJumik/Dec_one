"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ChevronDownIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type {
  XRaySearchSource,
  XRaySourceId,
} from "@/features/xray/utils/sources";

interface SourceSelectProps {
  sources: XRaySearchSource[];
  selected: XRaySourceId[];
  onChange: (selected: XRaySourceId[]) => void;
  disabled?: boolean;
}

export function SourceSelect({
  sources,
  selected,
  onChange,
  disabled = false,
}: SourceSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const t = useTranslations("xray.sources");
  const sourceIds = sources.map((source) => source.id);
  const allSelected =
    sourceIds.length > 0 &&
    selected.length === sourceIds.length &&
    sourceIds.every((id) => selected.includes(id));

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const visibleChips = allSelected
    ? [{ id: "all", label: t("all") }]
    : sources
        .filter((source) => selected.includes(source.id))
        .map((source) => ({ id: source.id, label: source.label }));

  function toggleAll() {
    onChange(allSelected ? [] : [...sourceIds]);
  }

  function toggleSource(id: XRaySourceId) {
    onChange(
      selected.includes(id)
        ? selected.filter((sourceId) => sourceId !== id)
        : [...selected, id]
    );
  }

  function removeChip(id: string, event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (id === "all") {
      onChange([]);
      return;
    }

    onChange(selected.filter((sourceId) => sourceId !== id));
  }

  return (
    <div ref={rootRef} className="relative z-30 w-full min-w-0">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => {
          if (!disabled) setIsOpen((current) => !current);
        }}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setIsOpen((current) => !current);
          }
        }}
        className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border border-input bg-background px-2.5 py-2 text-left transition hover:border-hover-border focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
      >
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          {visibleChips.length === 0 ? (
            <span className="text-sm text-muted-foreground">{t("choose")}</span>
          ) : (
            visibleChips.map((chip) => (
              <span
                key={chip.id}
                className="inline-flex min-w-0 items-center gap-1 rounded-lg border border-border bg-secondary py-1 pl-2 pr-1 text-sm text-secondary-foreground"
              >
                <span className="min-w-0 break-words">{chip.label}</span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={(event) => removeChip(chip.id, event)}
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-hover hover:text-foreground"
                  aria-label={t("remove", { label: chip.label })}
                >
                  <XIcon className="size-3.5" aria-hidden />
                </button>
              </span>
            ))
          )}
        </div>
        <ChevronDownIcon
          className={cn("size-4 shrink-0 text-muted-foreground", isOpen && "rotate-180")}
          aria-hidden
        />
      </div>

      {isOpen ? (
        <div
          role="listbox"
          className="absolute top-full left-0 z-50 mt-2 w-full rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-lg"
          onClick={(event) => event.stopPropagation()}
        >
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-hover">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleAll}
              disabled={disabled}
              className="size-4 accent-primary"
            />
            {t("all")}
          </label>
          <div className="my-1 border-t border-border" />
          {sources.map((source) => (
            <label
              key={source.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-hover"
            >
              <input
                type="checkbox"
                checked={selected.includes(source.id)}
                onChange={() => toggleSource(source.id)}
                disabled={disabled}
                className="size-4 accent-primary"
              />
              {source.label}
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}
