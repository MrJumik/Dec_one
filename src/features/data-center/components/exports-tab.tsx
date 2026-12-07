"use client";

import { formatDistanceToNow } from "date-fns";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDataCenter } from "@/features/data-center/hooks/use-data-center";
import { cn } from "@/lib/utils";

function ExportsTab() {
  const t = useTranslations("dataCenter");
  const { exports } = useDataCenter();

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {exports.map((destination) => {
        const Icon = destination.icon;
        const isConnected = destination.status === "connected";
        const lastExportLabel = destination.lastExportAt
          ? formatDistanceToNow(new Date(destination.lastExportAt), { addSuffix: true })
          : t("neverExported");

        return (
          <Card key={destination.id} className="border-border/80 bg-card/70">
            <CardHeader className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-xl",
                    destination.accentClass
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "rounded-lg px-2.5 py-0.5 text-xs font-medium",
                    isConnected
                      ? "border-success/30 bg-success/10 text-success"
                      : "border-border bg-muted/40 text-muted-foreground"
                  )}
                >
                  {isConnected ? t("status.connected") : t("status.notConnected")}
                </Badge>
              </div>
              <div>
                <CardTitle className="text-base">
                  {t(`exports.${destination.nameKey}`)}
                </CardTitle>
                <CardDescription className="mt-1">
                  {t(`exports.${destination.descriptionKey}`)}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
                <p className="text-xs font-medium text-muted-foreground">{t("lastExport")}</p>
                <p className="mt-1 text-sm font-medium text-foreground">{lastExportLabel}</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
                <p className="text-xs font-medium text-muted-foreground">{t("exportedRecords")}</p>
                <p className="mt-1 text-sm font-medium tabular-nums text-foreground">
                  {destination.exportedRecords.toLocaleString()}
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export { ExportsTab };
