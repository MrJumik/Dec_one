"use client";

import { useState, type KeyboardEvent } from "react";
import { XIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import {
  XRAY_MAX_TAG_LENGTH,
  XRAY_MAX_TAGS,
} from "@/features/xray/utils/validate";

interface ChipInputProps {
  id: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  disabled?: boolean;
}

export function ChipInput({
  id,
  values,
  onChange,
  placeholder,
  disabled = false,
}: ChipInputProps) {
  const [draft, setDraft] = useState("");
  const t = useTranslations("xray.chip");

  function addChip(rawValue: string) {
    const value = rawValue.trim();
    if (!value || value.length > XRAY_MAX_TAG_LENGTH) {
      setDraft("");
      return;
    }

    const exists = values.some(
      (item) => item.toLocaleLowerCase("uk") === value.toLocaleLowerCase("uk")
    );
    if (!exists && values.length < XRAY_MAX_TAGS) {
      onChange([...values, value]);
    }
    setDraft("");
  }

  function removeChip(index: number) {
    onChange(values.filter((_, itemIndex) => itemIndex !== index));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      addChip(draft);
      return;
    }

    if (event.key === "Backspace" && draft.length === 0 && values.length > 0) {
      event.preventDefault();
      onChange(values.slice(0, -1));
    }
  }

  return (
    <div
      className={cn(
        "flex min-h-11 flex-wrap items-center gap-2 rounded-xl border border-input bg-background px-2.5 py-2 transition focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20",
        disabled && "opacity-60"
      )}
    >
      {values.map((value, index) => (
        <span
          key={`${value}-${index}`}
          className="inline-flex min-w-0 items-center gap-1 rounded-lg border border-border bg-secondary py-1 pl-2 pr-1 text-sm text-secondary-foreground"
        >
          <span className="min-w-0 break-words">{value}</span>
          <button
            type="button"
            onClick={() => removeChip(index)}
            disabled={disabled}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-hover hover:text-foreground"
            aria-label={t("remove", { value })}
          >
            <XIcon className="size-3.5" aria-hidden />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value.slice(0, XRAY_MAX_TAG_LENGTH))}
        onKeyDown={handleKeyDown}
        onBlur={() => addChip(draft)}
        disabled={disabled || values.length >= XRAY_MAX_TAGS}
        placeholder={values.length === 0 ? placeholder : ""}
        className="min-w-[8rem] flex-1 bg-transparent py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed sm:min-w-[10rem]"
      />
    </div>
  );
}
