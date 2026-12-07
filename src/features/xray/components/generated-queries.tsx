"use client";

import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type { XRayGeneratedQuery } from "@/features/xray/types/xray.types";

interface GeneratedQueriesProps {
  queries: XRayGeneratedQuery[];
}

export function GeneratedQueries({ queries }: GeneratedQueriesProps) {
  const [open, setOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const t = useTranslations("xray.queries");

  if (queries.length === 0) {
    return null;
  }

  async function copyQuery(query: XRayGeneratedQuery) {
    const key = `${query.sourceId}:${query.query}`;
    try {
      await navigator.clipboard.writeText(query.query);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-border bg-secondary/40">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-foreground transition hover:bg-hover"
      >
        {t("toggle")}
        <ChevronDownIcon
          className={cn("size-4 text-muted-foreground", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open ? (
        <ul className="space-y-3 border-t border-border px-4 py-3">
          {queries.map((item) => {
            const key = `${item.sourceId}:${item.query}`;
            return (
              <li key={key}>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <p className="min-w-0 break-words text-sm font-medium text-foreground">
                    {item.sourceLabel}
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyQuery(item)}
                    className="inline-flex min-h-9 shrink-0 items-center rounded-md px-2 text-xs font-medium text-primary transition hover:bg-primary/10"
                  >
                    {copiedId === key ? t("copied") : t("copy")}
                  </button>
                </div>
                <p className="overflow-wrap-anywhere rounded-lg border border-border bg-card px-3 py-2 font-mono text-xs leading-5 text-muted-foreground">
                  {item.query}
                </p>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
