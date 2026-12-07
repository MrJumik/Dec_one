import type { ComponentProps } from "react"

import { Badge } from "@/components/ui/badge"

export type PriorityLevel = "urgent" | "high" | "medium" | "low" | "none"

const priorityConfig: Record<
  PriorityLevel,
  { label: string; variant: ComponentProps<typeof Badge>["variant"] }
> = {
  urgent: { label: "Urgent", variant: "destructive" },
  high: { label: "High", variant: "default" },
  medium: { label: "Medium", variant: "warning" },
  low: { label: "Low", variant: "secondary" },
  none: { label: "None", variant: "ghost" },
}

interface PriorityBadgeProps {
  priority: PriorityLevel
  size?: "default" | "sm" | "lg"
  className?: string
}

function PriorityBadge({
  priority,
  size = "default",
  className,
}: PriorityBadgeProps) {
  const config = priorityConfig[priority]

  return (
    <Badge variant={config.variant} size={size} className={className}>
      {config.label}
    </Badge>
  )
}

export { PriorityBadge, priorityConfig }
