"use client";

import { useCallback, useState } from "react";
import { BellIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { IconButton } from "@/components/ui/icon-button";
import { NotificationBadge } from "@/features/notifications/components/notification-badge";
import { NotificationDrawer } from "@/features/notifications/components/notification-drawer";
import { useNotificationsStore } from "@/features/notifications/stores/notifications.store";
import { cn } from "@/lib/utils";

interface NotificationBellProps {
  className?: string;
}

function NotificationBell({ className }: NotificationBellProps) {
  const tAria = useTranslations("common.aria");
  const [open, setOpen] = useState(false);
  const unreadCount = useNotificationsStore((state) =>
    state.notifications.filter((notification) => !notification.read).length
  );

  const handleToggle = useCallback(() => {
    setOpen((prev) => !prev);
  }, []);

  return (
    <>
      <div className={cn("relative", className)}>
        <IconButton
          variant="ghost"
          size="default"
          data-notification-trigger
          aria-label={
            unreadCount > 0
              ? `${tAria("notifications")}, ${unreadCount} ${tAria("unread")}`
              : tAria("notifications")
          }
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={handleToggle}
          className={cn(
            "size-10 rounded-xl text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            open && "bg-muted/60 text-foreground"
          )}
        >
          <BellIcon className="size-[18px]" />
        </IconButton>

        <NotificationBadge count={unreadCount} />
      </div>

      <NotificationDrawer open={open} onOpenChange={setOpen} />
    </>
  );
}

export { NotificationBell };
