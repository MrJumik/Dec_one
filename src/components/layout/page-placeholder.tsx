"use client";

import { useTranslations } from "next-intl";

type PlaceholderPage = "integrations" | "statistics" | "notifications" | "positions";

interface PagePlaceholderProps {
  page: PlaceholderPage;
}

function PagePlaceholder({ page }: PagePlaceholderProps) {
  const t = useTranslations("placeholders");

  return (
    <div className="rounded-2xl border border-border bg-card p-8">
      <h2 className="text-2xl font-bold tracking-tight text-foreground">{t(page)}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{t("pageComingSoon")}</p>
    </div>
  );
}

export { PagePlaceholder };
export type { PlaceholderPage };
