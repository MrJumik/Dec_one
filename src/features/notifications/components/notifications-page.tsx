"use client";

import { useCallback, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BellIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NOTIFICATION_FILTERS } from "@/features/notifications/constants/notification-config";
import { NotificationItem } from "@/features/notifications/components/notification-item";
import { useNotificationsStore } from "@/features/notifications/stores/notifications.store";
import type {
  Notification,
  NotificationFilter,
} from "@/features/notifications/types/notification.types";
import { filterNotifications } from "@/features/notifications/utils/filter-notifications";
import { fadeIn } from "@/lib/motion/presets";

function NotificationsPage() {
  const prefersReducedMotion = useReducedMotion();
  const t = useTranslations("notifications");
  const tFilters = useTranslations("notifications.filters");
  const tDrawer = useTranslations("commandCenter.notifications");
  const [filter, setFilter] = useState<NotificationFilter>("all");

  const notifications = useNotificationsStore((state) => state.notifications);
  const markAsRead = useNotificationsStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationsStore((state) => state.markAllAsRead);
  const clearAll = useNotificationsStore((state) => state.clearAll);

  const filteredNotifications = useMemo(
    () => filterNotifications(notifications, filter),
    [notifications, filter]
  );

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications]
  );

  const handleNotificationClick = useCallback(
    (notification: Notification) => {
      if (!notification.read) {
        markAsRead(notification.id);
      }
    },
    [markAsRead]
  );

  return (
    <motion.div
      className="mx-auto max-w-3xl space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <BellIcon className="size-5" aria-hidden />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h1>
              {unreadCount > 0 && (
                <p className="text-sm text-muted-foreground">
                  {t("unreadCount", { count: unreadCount })}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" className="rounded-xl" onClick={markAllAsRead}>
              {t("markAllRead")}
            </Button>
          )}
          {notifications.length > 0 && (
            <Button variant="ghost" size="sm" className="rounded-xl" onClick={clearAll}>
              {tDrawer("clearAll")}
            </Button>
          )}
        </div>
      </div>

      <Tabs
        value={filter}
        onValueChange={(value) => setFilter(value as NotificationFilter)}
      >
        <TabsList className="h-9 bg-muted/60">
          {NOTIFICATION_FILTERS.map((item) => (
            <TabsTrigger key={item.id} value={item.id} className="rounded-md px-3 text-sm">
              {tFilters(item.id)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/80">
        {filteredNotifications.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-foreground">{t("empty.title")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {filter === "unread" ? t("empty.caughtUp") : t("empty.filterEmpty")}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/60 p-2">
            {filteredNotifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onClick={handleNotificationClick}
                showAction
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

export { NotificationsPage };
