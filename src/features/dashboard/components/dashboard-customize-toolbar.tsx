"use client";

import {
  ChevronDownIcon,
  ChevronUpIcon,
  EyeIcon,
  EyeOffIcon,
  LayoutDashboardIcon,
  RotateCcwIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import type { DashboardWidgetId } from "@/features/profile/types/profile.types";
import { ROLE_DASHBOARD_WIDGETS } from "@/features/dashboard/constants/role-dashboard-config";
import type { Role } from "@/features/auth/types/auth.types";

interface DashboardCustomizeToolbarProps {
  role: Role;
  order: DashboardWidgetId[];
  isCustomizing: boolean;
  isWidgetVisible: (widgetId: DashboardWidgetId) => boolean;
  onToggleCustomize: () => void;
  onToggleWidget: (widgetId: DashboardWidgetId) => void;
  onMoveWidget: (widgetId: DashboardWidgetId, direction: "up" | "down") => void;
  onReset: () => void;
}

function DashboardCustomizeToolbar({
  role,
  order,
  isCustomizing,
  isWidgetVisible,
  onToggleCustomize,
  onToggleWidget,
  onMoveWidget,
  onReset,
}: DashboardCustomizeToolbarProps) {
  const t = useTranslations("dashboard.customize");
  const roleWidgets = ROLE_DASHBOARD_WIDGETS[role];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <LayoutDashboardIcon className="size-4" aria-hidden />
          <span>{isCustomizing ? t("editingHint") : t("hint")}</span>
        </div>
        <div className="flex items-center gap-2">
          {isCustomizing ? (
            <Button variant="outline" size="sm" className="rounded-xl" onClick={onReset}>
              <RotateCcwIcon className="size-4" aria-hidden />
              {t("reset")}
            </Button>
          ) : null}
          <Button
            variant={isCustomizing ? "default" : "outline"}
            size="sm"
            className="rounded-xl"
            onClick={onToggleCustomize}
          >
            {isCustomizing ? t("done") : t("customize")}
          </Button>
        </div>
      </div>

      {isCustomizing ? (
        <div className="rounded-2xl border border-dashed border-border/80 bg-card/40 p-4">
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t("widgetList")}
          </p>
          <ul className="space-y-2">
            {order.map((widgetId, index) => {
              const definition = roleWidgets.find((widget) => widget.id === widgetId);
              if (!definition) {
                return null;
              }

              const visible = isWidgetVisible(widgetId);

              return (
                <li
                  key={widgetId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/50 px-3 py-2"
                >
                  <span className="text-sm font-medium text-foreground">
                    {t(`widgets.${definition.messageKey}`)}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-lg"
                      disabled={index === 0}
                      onClick={() => onMoveWidget(widgetId, "up")}
                      aria-label={t("moveUp")}
                    >
                      <ChevronUpIcon className="size-4" aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-lg"
                      disabled={index === order.length - 1}
                      onClick={() => onMoveWidget(widgetId, "down")}
                      aria-label={t("moveDown")}
                    >
                      <ChevronDownIcon className="size-4" aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-lg"
                      onClick={() => onToggleWidget(widgetId)}
                      aria-label={visible ? t("hideWidget") : t("showWidget")}
                    >
                      {visible ? (
                        <EyeIcon className="size-4" aria-hidden />
                      ) : (
                        <EyeOffIcon className="size-4 text-muted-foreground" aria-hidden />
                      )}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export { DashboardCustomizeToolbar };
