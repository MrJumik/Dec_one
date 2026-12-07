"use client"

import type { LucideIcon } from "lucide-react"

import { Card } from "@/components/ui/card"
import { useRelativeTimeLabel } from "@/hooks/use-relative-time-label"
import { cn } from "@/lib/utils"

interface NotificationCardProps {
  title: string
  description?: string
  timestamp?: Date | string
  icon?: LucideIcon
  iconColor?: string
  unread?: boolean
  action?: React.ReactNode
  onClick?: () => void
  className?: string
}

function NotificationCardTimestamp({ timestamp }: { timestamp: Date }) {
  const timeAgo = useRelativeTimeLabel(timestamp)
  return <p className="text-xs text-muted-foreground">{timeAgo}</p>
}

function NotificationCard({
  title,
  description,
  timestamp,
  icon: Icon,
  iconColor = "text-primary",
  unread = false,
  action,
  onClick,
  className,
}: NotificationCardProps) {
  return (
    <Card
      interactive={!!onClick}
      onClick={onClick}
      className={cn(
        "flex-row items-start gap-3 p-4",
        unread && "border-primary/30 bg-primary/5",
        className
      )}
    >
      {Icon && (
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted",
            iconColor
          )}
        >
          <Icon className="size-4" />
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p className={cn("text-sm", unread ? "font-semibold" : "font-medium")}>
            {title}
          </p>
          {unread && (
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
          )}
        </div>
        {description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{description}</p>
        )}
        {timestamp instanceof Date ? (
          <NotificationCardTimestamp timestamp={timestamp} />
        ) : timestamp ? (
          <p className="text-xs text-muted-foreground">{timestamp}</p>
        ) : null}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Card>
  )
}

export { NotificationCard }
