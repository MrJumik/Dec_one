"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { format } from "date-fns";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  Loader2Icon,
  RefreshCwIcon,
  SettingsIcon,
  XCircleIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  IntegrationStatusBadge,
  useFormattedLastSync,
} from "@/features/integrations/components/integration-status-badge";
import { IntegrationSettingsDialog } from "@/features/integrations/components/integration-settings-dialog";
import { useIntegration } from "@/features/integrations/hooks/use-integrations";
import type { IntegrationId } from "@/features/integrations/types/integration.types";
import { ROUTES } from "@/lib/constants/routes";
import { fadeIn } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";
import { useDetailBreadcrumbLabel } from "@/hooks/use-detail-breadcrumb-label";

interface IntegrationDetailPageProps {
  integrationId: IntegrationId;
}

function IntegrationDetailPage({ integrationId }: IntegrationDetailPageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("integrations");
  const tActions = useTranslations("integrations.actions");
  const tSync = useTranslations("integrations.syncType");
  const tDetail = useTranslations("integrations.detail");
  const prefersReducedMotion = useReducedMotion();
  const { integration, activity, connect, disconnect, syncNow } = useIntegration(integrationId);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<"connect" | "disconnect" | "sync" | null>(
    null
  );

  useDetailBreadcrumbLabel(pathname, integration ? t(integration.nameKey) : undefined);

  useEffect(() => {
    if (!integration) {
      router.replace(ROUTES.DATA_CENTER);
    }
  }, [integration, router]);

  const lastSyncLabel = useFormattedLastSync(integration?.lastSyncAt ?? null);

  if (!integration) {
    return null;
  }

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
    <motion.div
      className="mx-auto max-w-5xl space-y-6 pb-8"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 rounded-xl text-muted-foreground hover:text-foreground"
        render={<Link href={ROUTES.DATA_CENTER} />}
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        {tDetail("back")}
      </Button>

      <div className="rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "flex size-14 shrink-0 items-center justify-center rounded-2xl",
                integration.accentClass
              )}
            >
              <Icon className="size-7" aria-hidden />
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {t(integration.nameKey)}
                </h1>
                <IntegrationStatusBadge status={integration.status} />
              </div>
              <p className="max-w-2xl text-sm text-muted-foreground">
                {t(integration.descriptionKey)}
              </p>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t(integration.categoryKey)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!isConnected ? (
              <Button
                className="rounded-xl"
                disabled={!integration.available || isBusy}
                onClick={() =>
                  void runAction(
                    "connect",
                    connect,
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
                className="rounded-xl"
                disabled={isBusy}
                onClick={() =>
                  void runAction(
                    "disconnect",
                    disconnect,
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
              className="rounded-xl"
              disabled={!integration.available}
              onClick={() => setSettingsOpen(true)}
            >
              <SettingsIcon className="size-4" aria-hidden />
              {tActions("settings")}
            </Button>

            <Button
              variant="secondary"
              className="rounded-xl"
              disabled={!isConnected || isBusy}
              onClick={() =>
                void runAction(
                  "sync",
                  syncNow,
                  t("toast.synced", { name: t(integration.nameKey) })
                )
              }
            >
              {pendingAction === "sync" ? (
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
              ) : (
                <RefreshCwIcon className="size-4" aria-hidden />
              )}
              {tActions("syncNow")}
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/80 bg-card/70">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("lastSync")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold text-foreground">{lastSyncLabel}</p>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card/70">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t("syncTypeLabel")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold text-foreground">
              {integration.syncType === "automatic" ? tSync("automatic") : tSync("manual")}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card/70">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {tDetail("account")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="truncate text-lg font-semibold text-foreground">
              {integration.settings.accountLabel || tDetail("notConfigured")}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/80 bg-card/70">
        <CardHeader>
          <CardTitle>{tDetail("configuration")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label className="text-xs text-muted-foreground">{tDetail("syncEnabled")}</Label>
            <p className="mt-1 text-sm font-medium text-foreground">
              {integration.settings.syncEnabled ? tDetail("yes") : tDetail("no")}
            </p>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">{tDetail("notifyOnFailure")}</Label>
            <p className="mt-1 text-sm font-medium text-foreground">
              {integration.settings.notifyOnFailure ? tDetail("yes") : tDetail("no")}
            </p>
          </div>
          {integration.id === "google-sheets" && integration.settings.spreadsheetId ? (
            <div className="sm:col-span-2">
              <Label className="text-xs text-muted-foreground">{tDetail("spreadsheetId")}</Label>
              <p className="mt-1 break-all font-mono text-sm text-foreground">
                {integration.settings.spreadsheetId}
              </p>
            </div>
          ) : null}
          {integration.id === "google-drive" && integration.settings.folderId ? (
            <div className="sm:col-span-2">
              <Label className="text-xs text-muted-foreground">{tDetail("folderId")}</Label>
              <p className="mt-1 break-all font-mono text-sm text-foreground">
                {integration.settings.folderId}
              </p>
            </div>
          ) : null}
          {integration.id === "jira" && (
            <>
              <div>
                <Label className="text-xs text-muted-foreground">{tDetail("projectKey")}</Label>
                <p className="mt-1 text-sm font-medium text-foreground">
                  {integration.settings.projectKey || tDetail("notConfigured")}
                </p>
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs text-muted-foreground">{tDetail("webhookUrl")}</Label>
                <p className="mt-1 break-all text-sm text-foreground">
                  {integration.settings.webhookUrl || tDetail("notConfigured")}
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card/70">
        <CardHeader>
          <CardTitle>{tDetail("activityTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {activity.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tDetail("noActivity")}</p>
          ) : (
            <ul className="space-y-3">
              {activity.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-start gap-3 rounded-xl border border-border/60 bg-muted/20 px-4 py-3"
                >
                  {entry.status === "success" ? (
                    <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                  ) : (
                    <XCircleIcon className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-foreground">{entry.message}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {format(new Date(entry.timestamp), "PPp")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <IntegrationSettingsDialog
        integration={integration}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />
    </motion.div>
  );
}

export { IntegrationDetailPage };
