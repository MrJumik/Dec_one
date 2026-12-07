"use client";

import { AlertTriangleIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { AttentionItem } from "@/features/dashboard/types/dashboard.types";
import { cn } from "@/lib/utils";

interface NeedAttentionCardProps {
  items: AttentionItem[];
  className?: string;
}

function NeedAttentionCard({ items, className }: NeedAttentionCardProps) {
  const t = useTranslations("dashboard.needAttentionCard");

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-warning/20">
            <AlertTriangleIcon className="size-4 text-warning" aria-hidden />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{t("title")}</p>
            <p className="text-xs text-muted-foreground">{t("description")}</p>
          </div>
        </div>
        <span className="rounded-lg bg-warning/20 px-2.5 py-1 text-lg font-bold tabular-nums text-warning">
          {items.length}
        </span>
      </div>

      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="rounded-xl border border-warning/20 bg-card/40 px-4 py-3 transition-colors hover:border-warning/30 hover:bg-card/60"
          >
            <p className="text-sm font-medium text-foreground">{item.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export { NeedAttentionCard };
