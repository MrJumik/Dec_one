"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRightIcon, BellOffIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NOTIFICATION_FILTERS } from "@/features/notifications/constants/notification-config";
import { NotificationItem } from "@/features/notifications/components/notification-item";
import { useNotificationsStore } from "@/features/notifications/stores/notifications.store";
import type {
  Notification,
  NotificationFilter,
} from "@/features/notifications/types/notification.types";
import { filterNotifications } from "@/features/notifications/utils/filter-notifications";
import { ROUTES } from "@/lib/constants/routes";
import { staggerContainer, staggerItem } from "@/lib/motion/presets";

interface NotificationDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function NotificationDrawer({ open, onOpenChange }: NotificationDrawerProps) {
  const t = useTranslations("notifications");
  const tFilters = useTranslations("notifications.filters");
  const tDrawer = useTranslations("commandCenter.notifications");
  const prefersReducedMotion = useReducedMotion();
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

  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full max-h-dvh w-full flex-col gap-0 overflow-hidden border-border bg-card p-0 sm:max-w-md"
      >
        <SheetHeader className="shrink-0 border-b border-border/60 px-6 py-5 text-left">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <SheetTitle className="text-lg font-semibold">{t("title")}</SheetTitle>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-primary/12 px-2 py-0.5 text-xs font-semibold text-primary">
                    {t("unreadBadge", { count: unreadCount })}
                  </span>
                )}
              </div>
              <SheetDescription>{t("subtitle")}</SheetDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3">
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 rounded-lg px-2.5 text-xs"
                onClick={markAllAsRead}
              >
                {t("markAllRead")}
              </Button>
            )}
            {notifications.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 rounded-lg px-2.5 text-xs text-muted-foreground"
                onClick={clearAll}
              >
                <Trash2Icon className="mr-1.5 size-3.5" aria-hidden />
                {tDrawer("clearAll")}
              </Button>
            )}
          </div>

          <Tabs
            value={filter}
            onValueChange={(value) => setFilter(value as NotificationFilter)}
            className="pt-3"
          >
            <TabsList className="h-8 w-full justify-start gap-0.5 overflow-x-auto bg-muted/60 p-0.5">
              {NOTIFICATION_FILTERS.map((item) => (
                <TabsTrigger
                  key={item.id}
                  value={item.id}
                  className="h-7 shrink-0 rounded-md px-2.5 text-xs"
                >
                  {tFilters(item.id)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </SheetHeader>

        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
          role="region"
          aria-label={t("title")}
          tabIndex={0}
        >
          <AnimatePresence mode="wait">
            {filteredNotifications.length === 0 ? (
              <motion.div
                key="empty"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center"
              >
                <div className="flex size-14 items-center justify-center rounded-2xl bg-muted/60">
                  <BellOffIcon className="size-6 text-muted-foreground" aria-hidden />
                </div>
                <p className="text-sm font-medium text-foreground">{t("empty.title")}</p>
                <p className="text-xs text-muted-foreground">
                  {filter === "unread" ? t("empty.caughtUp") : t("empty.filterEmpty")}
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="list"
                className="space-y-0.5 p-3"
                variants={staggerContainer}
                initial={prefersReducedMotion ? false : "initial"}
                animate={prefersReducedMotion ? undefined : "animate"}
              >
                {filteredNotifications.map((notification) => (
                  <motion.div key={notification.id} variants={staggerItem}>
                    <NotificationItem
                      notification={notification}
                      onClick={handleNotificationClick}
                      showAction
                    />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="shrink-0 border-t border-border/60 p-3">
          <Button
            variant="ghost"
            className="h-10 w-full justify-between rounded-xl px-3 text-sm font-medium"
            render={<Link href={ROUTES.NOTIFICATIONS} onClick={handleClose} />}
          >
            {t("viewAll")}
            <ArrowRightIcon className="size-4" aria-hidden />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export { NotificationDrawer };
