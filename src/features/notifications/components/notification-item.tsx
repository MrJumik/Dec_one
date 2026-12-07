"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import type { Notification } from "@/features/notifications/types/notification.types";
import { NOTIFICATION_TYPE_CONFIG } from "@/features/notifications/constants/notification-config";
import { cn } from "@/lib/utils";

interface NotificationItemProps {
  notification: Notification;
  onClick?: (notification: Notification) => void;
  compact?: boolean;
  showAction?: boolean;
}

function NotificationItem({
  notification,
  onClick,
  compact = false,
  showAction = false,
}: NotificationItemProps) {
  const tAria = useTranslations("common.aria");
  const config = NOTIFICATION_TYPE_CONFIG[notification.type];
  const Icon = config.icon;

  const handleClick = () => onClick?.(notification);

  const hasAction =
    showAction && Boolean(notification.actionHref && notification.actionLabel);

  const cardContent = (
    <>
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl",
          config.iconClassName
        )}
      >
        <Icon className="size-4" aria-hidden />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              "text-sm text-foreground",
              notification.read ? "font-medium" : "font-semibold"
            )}
          >
            {notification.title}
          </p>
          {!notification.read && (
            <span
              className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
              aria-label={tAria("unread")}
            />
          )}
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {notification.description}
        </p>
        <time className="mt-1 block text-[11px] text-muted-foreground">{notification.time}</time>
      </div>
    </>
  );

  const buttonClassName = cn(
    "flex w-full items-start gap-3 rounded-xl text-left outline-none transition-colors",
    "focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-popover",
    compact ? "px-2 py-2.5" : "px-3 py-3",
    !notification.read && "bg-primary/[0.04]"
  );

  const actionInsetClassName = compact
    ? "pl-[calc(0.5rem+2.25rem+0.75rem)]"
    : "pl-[calc(0.75rem+2.25rem+0.75rem)]";

  if (hasAction) {
    return (
      <div className="w-full">
        <button
          type="button"
          onClick={handleClick}
          className={cn(buttonClassName, hasAction && "pb-0")}
        >
          {cardContent}
        </button>
        <div className={cn("pt-2", compact ? "px-2 pb-2.5" : "px-3 pb-3", actionInsetClassName)}>
          <Button
            variant="outline"
            size="sm"
            className="h-8 rounded-lg px-3 text-xs"
            onClick={(event) => event.stopPropagation()}
            render={
              <Link
                href={notification.actionHref!}
                onClick={(event) => event.stopPropagation()}
              />
            }
          >
            {notification.actionLabel}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <button type="button" onClick={handleClick} className={buttonClassName}>
      {cardContent}
    </button>
  );
}

export { NotificationItem };
