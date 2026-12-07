"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarCheck2Icon, ExternalLinkIcon, Link2Icon, UnlinkIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ConfirmationModal } from "@/components/shared/confirmation-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useSession } from "@/features/auth/context/session-context";
import {
  useCalendarConnections,
  useDisconnectCalendarConnectionMutation,
} from "@/features/calendar/hooks/use-calendar";
import { startCalendarGoogleConnection } from "@/features/calendar/services/calendar-api.service";
import type { GoogleCalendarConnection } from "@/features/calendar/types/calendar.types";
import { motion, useReducedMotion } from "framer-motion";
import { fadeIn } from "@/lib/motion/presets";

type ConnectionStatus = GoogleCalendarConnection["status"];

function StatusBadge({ status }: { status: ConnectionStatus }) {
  const t = useTranslations("calendar.connections.status");
  const variant =
    status === "active" ? "default" : status === "expired" ? "secondary" : "outline";
  return <Badge variant={variant}>{t(status)}</Badge>;
}

export function CalendarConnectionsSettingsPage() {
  const t = useTranslations("calendar.connections");
  const prefersReducedMotion = useReducedMotion();
  const { session } = useSession();
  const { data, isLoading, error } = useCalendarConnections();
  const disconnectMutation = useDisconnectCalendarConnectionMutation();
  const [connecting, setConnecting] = useState(false);
  const [toDisconnect, setToDisconnect] = useState<GoogleCalendarConnection | null>(null);
  const [callbackStatus, setCallbackStatus] = useState<string | null>(null);

  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get("google");
    if (status) setCallbackStatus(status);
  }, []);

  const ownConnection = useMemo(
    () =>
      data?.connections.find(
        (connection) =>
          connection.ownerKind === "internal" && connection.ownerUserId === session?.user.id
      ) ?? null,
    [data, session?.user.id]
  );

  const connectedExternalIds = useMemo(
    () =>
      new Set(
        data?.connections
          .filter((connection) => connection.ownerKind === "external" && connection.status === "active")
          .map((connection) => connection.externalPersonId)
          .filter((id): id is string => Boolean(id))
      ),
    [data]
  );

  const handleConnect = async (ownerKind: "internal" | "external", externalPersonId?: string) => {
    setConnecting(true);
    try {
      const result = await startCalendarGoogleConnection(ownerKind, externalPersonId);
      window.location.assign(result.url);
    } catch (connectionError) {
      toast.error(
        connectionError instanceof Error ? connectionError.message : t("toast.connectFailed")
      );
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!toDisconnect) return;
    try {
      await disconnectMutation.mutateAsync(toDisconnect.id);
      toast.success(t("toast.disconnected"));
      setToDisconnect(null);
    } catch (disconnectError) {
      toast.error(
        disconnectError instanceof Error ? disconnectError.message : t("toast.disconnectFailed")
      );
    }
  };

  return (
    <motion.div
      className="mx-auto max-w-3xl space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>

      {callbackStatus ? (
        <div
          className={`rounded-xl border p-4 text-sm ${
            callbackStatus === "connected"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
              : "border-destructive/30 bg-destructive/5 text-destructive"
          }`}
        >
          {callbackStatus === "connected"
            ? t("callback.connected")
            : callbackStatus === "denied"
              ? t("callback.denied")
              : t("callback.error")}
        </div>
      ) : null}

      <section className="rounded-2xl border border-border/80 bg-card/60 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">{t("own.title")}</h2>
            <p className="text-sm text-muted-foreground">{t("own.description")}</p>
          </div>
          {isLoading ? (
            <Spinner className="size-5" />
          ) : ownConnection ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setToDisconnect(ownConnection)}
              disabled={disconnectMutation.isPending}
            >
              <UnlinkIcon className="size-3.5" aria-hidden />
              {t("disconnect")}
            </Button>
          ) : (
            <Button size="sm" onClick={() => void handleConnect("internal")} disabled={connecting}>
              {connecting ? (
                <Spinner className="size-3.5" />
              ) : (
                <Link2Icon className="size-3.5" aria-hidden />
              )}
              {t("connect")}
            </Button>
          )}
        </div>

        {error ? <p className="mt-4 text-sm text-destructive">{t("loadFailed")}</p> : null}

        {ownConnection ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background/40 p-3 text-sm">
            <CalendarCheck2Icon className="size-4 text-primary" aria-hidden />
            <span className="font-medium text-foreground">{ownConnection.googleAccountEmail}</span>
            <StatusBadge status={ownConnection.status} />
            <span className="text-xs text-muted-foreground">
              {t("connectedAt", { date: new Date(ownConnection.connectedAt).toLocaleString() })}
            </span>
          </div>
        ) : !isLoading ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            {t("own.empty")}
          </p>
        ) : null}
      </section>

      {data?.canManageAll ? (
        <section className="rounded-2xl border border-border/80 bg-card/60 p-5">
          <h2 className="text-base font-semibold text-foreground">{t("all.title")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("all.description")}</p>

          <div className="mt-4 space-y-2">
            {data.connections.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                {t("all.empty")}
              </p>
            ) : (
              data.connections.map((connection) => (
                <div
                  key={connection.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/40 p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">
                      {connection.googleAccountEmail}
                    </span>
                    <StatusBadge status={connection.status} />
                    <span className="text-xs text-muted-foreground">
                      {connection.ownerKind === "internal"
                        ? t("all.internal")
                        : t("all.external")}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    onClick={() => setToDisconnect(connection)}
                    disabled={disconnectMutation.isPending}
                  >
                    {t("disconnect")}
                  </Button>
                </div>
              ))
            )}
          </div>
        </section>
      ) : null}

      {data?.canManageAll ? (
        <section className="rounded-2xl border border-border/80 bg-card/60 p-5">
          <h2 className="text-base font-semibold text-foreground">{t("external.title")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("external.description")}</p>

          <div className="mt-4 space-y-2">
            {data.externalPeople.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                {t("external.empty")}
              </p>
            ) : (
              data.externalPeople.map((person) => (
                <div
                  key={person.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/40 p-3 text-sm"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium text-foreground">{person.displayName}</p>
                    <p className="text-xs text-muted-foreground">{person.email}</p>
                  </div>
                  {connectedExternalIds.has(person.id) ? (
                    <Badge variant="secondary">{t("external.connected")}</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleConnect("external", person.id)}
                      disabled={connecting}
                    >
                      <Link2Icon className="size-3.5" aria-hidden />
                      {t("external.connect")}
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      ) : null}

      <div className="rounded-xl border border-border/80 bg-muted/30 p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">{t("privacy.title")}</p>
        <p className="mt-1">{t("privacy.description")}</p>
        <p className="mt-1 flex items-center gap-1">
          <ExternalLinkIcon className="size-3.5" aria-hidden />
          {t("privacy.oneWay")}
        </p>
      </div>

      <ConfirmationModal
        open={Boolean(toDisconnect)}
        onOpenChange={(open) => {
          if (!open) setToDisconnect(null);
        }}
        title={t("disconnectTitle")}
        description={t("disconnectDescription")}
        confirmLabel={t("disconnect")}
        variant="destructive"
        isLoading={disconnectMutation.isPending}
        onConfirm={() => void handleDisconnect()}
      />
    </motion.div>
  );
}
