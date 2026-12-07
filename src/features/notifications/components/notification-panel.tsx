"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRightIcon, BellOffIcon } from "lucide-react";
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
import { ROUTES } from "@/lib/constants/routes";
import { fadeInScale, staggerContainer, staggerItem } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";

interface NotificationPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClose?: () => void;
  className?: string;
  showViewAll?: boolean;
}

function NotificationPanel({
  open,
  onOpenChange,
  onClose,
  className,
  showViewAll = true,
}: NotificationPanelProps) {
  const t = useTranslations("notifications");
  const tFilters = useTranslations("notifications.filters");
  const tAria = useTranslations("common.aria");
  const prefersReducedMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<NotificationFilter>("all");

  const notifications = useNotificationsStore((state) => state.notifications);
  const markAsRead = useNotificationsStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationsStore((state) => state.markAllAsRead);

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

  const handleMarkAllRead = useCallback(() => {
    markAllAsRead();
  }, [markAllAsRead]);

  const handleViewAll = useCallback(() => {
    onOpenChange(false);
    onClose?.();
  }, [onClose, onOpenChange]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      if ((target as HTMLElement).closest?.("[data-notification-trigger]")) return;
      onOpenChange(false);
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, onOpenChange]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-label={tAria("notifications")}
          initial={prefersReducedMotion ? false : "initial"}
          animate={prefersReducedMotion ? undefined : "animate"}
          exit={prefersReducedMotion ? undefined : "exit"}
          variants={fadeInScale}
          className={cn(
            "absolute top-[calc(100%+8px)] right-0 z-50 flex w-[400px] max-h-[min(70vh,calc(100dvh-5rem))] flex-col overflow-hidden rounded-2xl border border-border/80 bg-popover/95 shadow-xl ring-1 ring-foreground/5 backdrop-blur-xl",
            className
          )}
        >
          <div className="shrink-0 border-b border-border/60 px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold tracking-tight text-foreground">
                    {t("title")}
                  </h2>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-primary/12 px-2 py-0.5 text-xs font-semibold text-primary">
                      {t("unreadBadge", { count: unreadCount })}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
              </div>
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 shrink-0 rounded-lg px-2.5 text-xs"
                  onClick={handleMarkAllRead}
                >
                  {t("markAllRead")}
                </Button>
              )}
            </div>
          </div>

          <div className="shrink-0 border-b border-border/60 px-4 py-3">
            <Tabs
              value={filter}
              onValueChange={(value) => setFilter(value as NotificationFilter)}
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
          </div>

          <div
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
            role="region"
            aria-label={t("title")}
            tabIndex={0}
          >
            {filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-muted/60">
                  <BellOffIcon className="size-5 text-muted-foreground" aria-hidden />
                </div>
                <p className="text-sm font-medium text-foreground">{t("empty.title")}</p>
                <p className="text-xs text-muted-foreground">
                  {filter === "unread" ? t("empty.caughtUp") : t("empty.filterEmpty")}
                </p>
              </div>
            ) : (
              <motion.div
                className="space-y-0.5 p-2"
                variants={staggerContainer}
                initial={prefersReducedMotion ? false : "initial"}
                animate={prefersReducedMotion ? undefined : "animate"}
              >
                {filteredNotifications.map((notification) => (
                  <motion.div key={notification.id} variants={staggerItem}>
                    <NotificationItem
                      notification={notification}
                      onClick={handleNotificationClick}
                    />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>

          {showViewAll && (
            <div className="shrink-0 border-t border-border/60 p-2">
              <Button
                variant="ghost"
                className="h-10 w-full justify-between rounded-xl px-3 text-sm font-medium"
                render={<Link href={ROUTES.NOTIFICATIONS} onClick={handleViewAll} />}
              >
                {t("viewAll")}
                <ArrowRightIcon className="size-4" aria-hidden />
              </Button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { NotificationPanel };
