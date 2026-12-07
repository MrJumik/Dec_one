"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRightIcon, Loader2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import {
  IntegrationStatusBadge,
  useFormattedLastSync,
} from "@/features/integrations/components/integration-status-badge";
import { IntegrationSettingsDialog } from "@/features/integrations/components/integration-settings-dialog";
import type { IntegrationViewModel } from "@/features/integrations/types/integration.types";
import {
  connectIntegration,
  disconnectIntegration,
  syncIntegrationNow,
} from "@/features/integrations/services/integration.service";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

interface IntegrationCardProps {
  integration: IntegrationViewModel;
}

function IntegrationCard({ integration }: IntegrationCardProps) {
  const t = useTranslations("integrations");
  const tActions = useTranslations("integrations.actions");
  const tSync = useTranslations("integrations.syncType");
  const prefersReducedMotion = useReducedMotion();
  const lastSyncLabel = useFormattedLastSync(integration.lastSyncAt);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    "connect" | "disconnect" | "sync" | null
  >(null);

  const Icon = integration.icon;
  const isConnected = integration.status === "connected";
  const isBusy = pendingAction !== null;

  const runAction = async (
    action: "connect" | "disconnect" | "sync",
    handler: () => Promise<void>,
    successMessage: string
  ) => {
    setPendingAction(action);
    try {
      await handler();
      toast.success(successMessage);
    } catch {
      toast.error(t("toast.actionFailed"));
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <>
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
                    integration.accentClass
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-foreground">
                      {t(integration.nameKey)}
                    </h3>
                    <IntegrationStatusBadge status={integration.status} />
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {t(integration.descriptionKey)}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                className="shrink-0 rounded-lg"
                render={<Link href={ROUTES.INTEGRATION(integration.id)} aria-label={tActions("openDetails")} />}
              >
                <ArrowUpRightIcon className="size-4" aria-hidden />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="grid gap-3 pb-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
              <p className="text-xs font-medium text-muted-foreground">{t("lastSync")}</p>
              <p className="mt-1 text-sm font-medium text-foreground">{lastSyncLabel}</p>
            </div>
            <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5">
              <p className="text-xs font-medium text-muted-foreground">{t("syncTypeLabel")}</p>
              <p className="mt-1 text-sm font-medium text-foreground">
                {integration.syncType === "automatic" ? tSync("automatic") : tSync("manual")}
              </p>
            </div>
          </CardContent>

          <CardFooter className="mt-auto flex flex-wrap gap-2 border-t border-border/60 pt-4">
            {!isConnected ? (
              <Button
                size="sm"
                className="rounded-xl"
                disabled={!integration.available || isBusy}
                onClick={() =>
                  void runAction(
                    "connect",
                    () => connectIntegration(integration.id),
                    t("toast.connected", { name: t(integration.nameKey) })
                  )
                }
              >
                {pendingAction === "connect" ? (
                  <Loader2Icon className="size-4 animate-spin" aria-hidden />
                ) : null}
                {integration.available ? tActions("connect") : tActions("comingSoon")}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                disabled={isBusy}
                onClick={() =>
                  void runAction(
                    "disconnect",
                    () => disconnectIntegration(integration.id),
                    t("toast.disconnected", { name: t(integration.nameKey) })
                  )
                }
              >
                {pendingAction === "disconnect" ? (
                  <Loader2Icon className="size-4 animate-spin" aria-hidden />
                ) : null}
                {tActions("disconnect")}
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              disabled={!integration.available}
              onClick={() => setSettingsOpen(true)}
            >
              {tActions("settings")}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              className="rounded-xl"
              disabled={!isConnected || isBusy}
              onClick={() =>
                void runAction(
                  "sync",
                  () => syncIntegrationNow(integration.id),
                  t("toast.synced", { name: t(integration.nameKey) })
                )
              }
            >
              {pendingAction === "sync" ? (
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
              ) : null}
              {tActions("syncNow")}
            </Button>
          </CardFooter>
        </Card>
      </motion.div>

      <IntegrationSettingsDialog
        integration={integration}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />
    </>
  );
}

export { IntegrationCard };
