"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AccessAuditAction, AccessAuditEvent } from "@/features/auth/types/auth.types";
import { useAccessControlStore } from "@/lib/access-control/store";
import { fadeIn } from "@/lib/motion/presets";

const ACTIONS: AccessAuditAction[] = [
  "role_created",
  "role_updated",
  "role_duplicated",
  "role_activated",
  "role_deactivated",
  "role_deleted",
  "user_role_assigned",
  "user_overrides_updated",
  "user_scope_updated",
  "impersonation_started",
  "impersonation_exited",
  "impersonation_expired",
  "impersonation_denied",
];

interface ServerAuditEventResponse {
  id: string;
  createdAt: string;
  action: AccessAuditAction;
  actorId: string;
  actorName: string;
  actorRole: string;
  targetId: string | null;
  targetName: string | null;
  metadata: Record<string, unknown>;
}

function toAuditEvent(event: ServerAuditEventResponse): AccessAuditEvent {
  return {
    id: event.id,
    createdAt: event.createdAt,
    action: event.action,
    actorId: event.actorId,
    actorName: event.actorName,
    targetType: "user",
    targetId: event.targetId ?? "—",
    targetName: event.targetName ?? "—",
    before: null,
    after: event.metadata,
    metadata: { actorRole: event.actorRole },
  };
}

function formatTimestamp(value: string): string {
  return value.replace("T", " ").slice(0, 19);
}

function SystemAuditPage() {
  const t = useTranslations("superAdmin.auditPage");
  const prefersReducedMotion = useReducedMotion();
  const localEvents = useAccessControlStore((state) => state.auditEvents);
  const [serverEvents, setServerEvents] = useState<AccessAuditEvent[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch("/api/impersonation/audit", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          return;
        }
        const data = (await response.json()) as { events: ServerAuditEventResponse[] };
        setServerEvents(data.events.map(toAuditEvent));
      } catch {
        // Audit history is best-effort when Supabase is not configured.
      }
    })();

    return () => controller.abort();
  }, []);

  const events = [...localEvents, ...serverEvents].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  return (
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>

      {events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border py-16 text-center">
          <p className="text-sm font-medium text-foreground">{t("empty.title")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("empty.description")}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/80">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("columns.when")}</TableHead>
                <TableHead>{t("columns.action")}</TableHead>
                <TableHead>{t("columns.actor")}</TableHead>
                <TableHead>{t("columns.target")}</TableHead>
                <TableHead className="text-right">{t("columns.details")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((event) => (
                <TableRow key={event.id}>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatTimestamp(event.createdAt)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {ACTIONS.includes(event.action)
                        ? t(`actions.${event.action}`)
                        : event.action}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-foreground">{event.actorName}</p>
                    <p className="text-xs text-muted-foreground">{event.actorId}</p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm text-foreground">{event.targetName}</p>
                    <p className="text-xs text-muted-foreground">
                      {t(`targetTypes.${event.targetType}`)} · {event.targetId}
                    </p>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setExpandedId((current) => (current === event.id ? null : event.id))
                      }
                    >
                      {expandedId === event.id ? t("hideDetails") : t("showDetails")}
                    </Button>
                    {expandedId === event.id ? (
                      <pre className="mt-2 max-w-md overflow-x-auto rounded-lg bg-muted/40 p-3 text-left text-xs text-muted-foreground">
                        {JSON.stringify(
                          {
                            before: event.before,
                            after: event.after,
                            metadata: event.metadata,
                          },
                          null,
                          2
                        )}
                      </pre>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </motion.div>
  );
}

export { SystemAuditPage };
