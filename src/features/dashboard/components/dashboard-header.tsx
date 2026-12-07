"use client";

import { useState } from "react";
import { RefreshCwIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useClientDateLabel } from "@/hooks/use-client-date-label";

function DashboardHeader() {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common.actions");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { label: today, isoDate } = useClientDateLabel("EEEE, MMMM d, yyyy");

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    setIsRefreshing(false);
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h2>
        <p className="text-sm font-normal text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="flex items-center gap-3">
        <time
          dateTime={isoDate || undefined}
          className="text-sm font-normal text-muted-foreground"
        >
          {today}
        </time>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing}
          aria-busy={isRefreshing}
          className="rounded-xl"
        >
          {isRefreshing ? (
            <Spinner size="sm" className="text-muted-foreground" />
          ) : (
            <RefreshCwIcon className="size-4" aria-hidden />
          )}
          {tCommon("refresh")}
        </Button>
      </div>
    </div>
  );
}

export { DashboardHeader };
