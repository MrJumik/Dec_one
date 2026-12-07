"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DashboardSection } from "@/features/dashboard/components/dashboard-section";
import { useRoleLabel } from "@/i18n/hooks/use-role-label";
import { useAuth } from "@/features/auth/context/authentication-context";
import { useRole } from "@/features/auth/context/role-context";
import type { Role } from "@/features/auth/types/auth.types";
import { useTechAdminOverview } from "@/features/tech-admin/hooks/use-tech-admin-overview";
import { ROUTES } from "@/lib/constants/routes";
import { fadeIn } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";

function formatTime(value: string): string {
  return new Date(value).toLocaleString();
}

function TechAdminDashboard() {
  const t = useTranslations("superAdmin");
  const tGreeting = useTranslations("dashboard.greeting");
  const tIntegrations = useTranslations("integrations");
  const prefersReducedMotion = useReducedMotion();
  const { user } = useAuth();
  const { role } = useRole();
  const roleLabel = useRoleLabel(role);
  const overview = useTechAdminOverview();
  const firstName = user?.fullName?.split(" ")[0] ?? tGreeting("fallbackName");

  return (
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="rounded-2xl border border-border/80 bg-gradient-to-br from-card/90 via-card/70 to-primary/5 p-6 backdrop-blur-sm">
        <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
          {tGreeting("welcome", { name: firstName })}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
        {roleLabel ? (
          <div className="mt-4 inline-flex items-center rounded-xl border border-border/80 bg-background/60 px-3 py-1.5 text-xs font-medium text-muted-foreground">
            {tGreeting("roleBadge", { role: roleLabel })}
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <OverviewStat label={t("stats.totalUsers")} value={overview.totalUsers} href={ROUTES.USERS} />
        <OverviewStat label={t("stats.activeUsers")} value={overview.activeUsers} href={ROUTES.USERS} />
        <OverviewStat label={t("stats.pendingUsers")} value={overview.pendingUsers} href={ROUTES.USERS} />
        <OverviewStat
          label={t("stats.integrations")}
          value={overview.integrations.filter((item) => item.status === "connected").length}
          href={ROUTES.DATA_CENTER}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DashboardSection title={t("roleDistribution.title")} description={t("roleDistribution.description")}>
          <ul className="space-y-2">
            {overview.roleDistribution.map((item) => (
              <RoleDistributionRow key={item.role} role={item.role as Role} count={item.count} />
            ))}
          </ul>
        </DashboardSection>

        <DashboardSection
          title={t("integrations.title")}
          description={t("integrations.description")}
          action={
            <Button variant="ghost" size="sm" className="rounded-lg" render={<Link href={ROUTES.DATA_CENTER} />}>
              {t("integrations.open")}
            </Button>
          }
        >
          <ul className="space-y-2">
            {overview.integrations.map((integration) => (
              <li
                key={integration.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/40 px-4 py-3"
              >
                <p className="truncate text-sm font-medium text-foreground">
                  {tIntegrations(integration.nameKey)}
                </p>
                <Badge variant={integration.status === "connected" ? "success" : "outline"}>
                  {t(`integrations.status.${integration.status}`)}
                </Badge>
              </li>
            ))}
          </ul>
        </DashboardSection>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DashboardSection title={t("errors.title")} description={t("errors.description")}>
          {overview.errors.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("errors.empty")}</p>
          ) : (
            <ul className="space-y-2">
              {overview.errors.map((error) => (
                <li key={error.id} className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-foreground">{error.source}</p>
                    <time className="text-[11px] text-muted-foreground">{formatTime(error.timestamp)}</time>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{error.message}</p>
                </li>
              ))}
            </ul>
          )}
        </DashboardSection>

        <DashboardSection title={t("events.title")} description={t("events.description")}>
          <ul className="space-y-2">
            {overview.events.map((event) => (
              <li key={event.id} className="rounded-xl border border-border/60 bg-card/40 px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-foreground">{event.title}</p>
                  <Badge
                    variant={
                      event.severity === "error"
                        ? "destructive"
                        : event.severity === "warning"
                          ? "warning"
                          : "secondary"
                    }
                  >
                    {t(`events.severity.${event.severity}`)}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{event.description}</p>
                <time className="mt-2 block text-[11px] text-muted-foreground">
                  {formatTime(event.timestamp)}
                </time>
              </li>
            ))}
          </ul>
        </DashboardSection>
      </div>
    </motion.div>
  );
}

function OverviewStat({
  label,
  value,
  href,
}: {
  label: string;
  value: number;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-border/80 bg-card/80 p-5 transition-colors hover:border-border hover:bg-card"
    >
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{value.toLocaleString()}</p>
    </Link>
  );
}

function RoleDistributionRow({ role, count }: { role: Role; count: number }) {
  const label = useRoleLabel(role);

  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/40 px-4 py-3">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <span className={cn("text-sm tabular-nums text-muted-foreground")}>{count}</span>
    </li>
  );
}

export { TechAdminDashboard };
