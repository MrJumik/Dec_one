"use client";

import { useTranslations } from "next-intl";

import { DataCenterLogItem } from "@/features/data-center/components/data-center-log-item";
import { useDataCenter } from "@/features/data-center/hooks/use-data-center";

function LogsTab() {
  const t = useTranslations("dataCenter.logs");
  const { activityLogs } = useDataCenter();

  return (
    <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/80 backdrop-blur-sm">
      <div className="border-b border-border/60 px-5 py-4">
        <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)] gap-4 text-xs font-medium uppercase tracking-wide text-muted-foreground max-md:hidden">
          <span>{t("columns.timestamp")}</span>
          <span>{t("columns.source")}</span>
          <span className="text-right">{t("columns.status")}</span>
        </div>
      </div>

      {activityLogs.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="text-sm font-medium text-foreground">{t("empty.title")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("empty.description")}</p>
        </div>
      ) : (
        <ul>
          {activityLogs.map((entry, index) => (
            <DataCenterLogItem
              key={entry.id}
              entry={entry}
              isLast={index === activityLogs.length - 1}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

export { LogsTab };
