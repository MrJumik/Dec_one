"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import type { ImportSourceViewModel } from "@/features/data-center/types/data-center.types";
import { cn } from "@/lib/utils";

interface ImportSourceCardProps {
  source: ImportSourceViewModel;
}

function ImportSourceCard({ source }: ImportSourceCardProps) {
  const t = useTranslations("dataCenter");
  const tStatus = useTranslations("dataCenter.status");
  const prefersReducedMotion = useReducedMotion();
  const Icon = source.icon;
  const isConnected = source.status === "connected";

  const lastImportLabel = source.lastImportAt
    ? formatDistanceToNow(new Date(source.lastImportAt), { addSuffix: true })
    : t("neverImported");

  const handleOpen = () => {
    if (source.openHref) {
      return;
    }

    toast.info(t("openComingSoon", { name: t(`imports.${source.nameKey}`) }));
  };

  return (
    <motion.div
      whileHover={prefersReducedMotion ? undefined : { y: -2 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="flex h-full flex-col border-border/80 bg-card/70 backdrop-blur-sm">
        <CardHeader className="space-y-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <div
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-xl",
                  source.accentClass
                )}
              >
                <Icon className="size-5" aria-hidden />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-foreground">
                    {t(`imports.${source.nameKey}`)}
                  </h3>
                  <Badge
                    variant="outline"
                    className={cn(
                      "rounded-lg px-2.5 py-0.5 text-xs font-medium",
                      isConnected
                        ? "border-success/30 bg-success/10 text-success"
                        : "border-border bg-muted/40 text-muted-foreground"
                    )}
                  >
                    {isConnected ? tStatus("connected") : tStatus("notConnected")}
                  </Badge>
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {t(`imports.${source.descriptionKey}`)}
                </p>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="grid gap-3 pb-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
            <p className="text-xs font-medium text-muted-foreground">{t("lastImport")}</p>
            <p className="mt-1 text-sm font-medium text-foreground">{lastImportLabel}</p>
          </div>
          <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
            <p className="text-xs font-medium text-muted-foreground">{t("importedRecords")}</p>
            <p className="mt-1 text-sm font-medium text-foreground tabular-nums">
              {source.importedRecords.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
            <p className="text-xs font-medium text-muted-foreground">{t("errors")}</p>
            <p
              className={cn(
                "mt-1 text-sm font-medium tabular-nums",
                source.errors > 0 ? "text-destructive" : "text-foreground"
              )}
            >
              {source.errors.toLocaleString()}
            </p>
          </div>
        </CardContent>

        <CardFooter className="mt-auto border-t border-border/60 pt-4">
          {source.openHref ? (
            <Button
              size="sm"
              className="rounded-xl"
              render={
                <Link href={source.openHref}>
                  {t("open")}
                  <ArrowUpRightIcon className="size-4" aria-hidden />
                </Link>
              }
            />
          ) : (
            <Button size="sm" className="rounded-xl" onClick={handleOpen}>
              {t("open")}
              <ArrowUpRightIcon className="size-4" aria-hidden />
            </Button>
          )}
        </CardFooter>
      </Card>
    </motion.div>
  );
}

export { ImportSourceCard };
