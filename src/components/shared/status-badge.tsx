import type { ComponentProps } from "react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type PipelineStage =
  | "new"
  | "screening"
  | "phone_screen"
  | "technical"
  | "onsite"
  | "offer"
  | "hired"
  | "rejected"
  | "on_hold"

const stageConfig: Record<
  PipelineStage,
  { label: string; variant: ComponentProps<typeof Badge>["variant"]; dot: string }
> = {
  new: { label: "New", variant: "info", dot: "bg-info" },
  screening: { label: "Screening", variant: "default", dot: "bg-primary" },
  phone_screen: { label: "Phone Screen", variant: "purple", dot: "bg-[#a855f7]" },
  technical: { label: "Technical", variant: "purple", dot: "bg-[#a855f7]" },
  onsite: { label: "Onsite", variant: "warning", dot: "bg-warning" },
  offer: { label: "Offer", variant: "success", dot: "bg-success" },
  hired: { label: "Hired", variant: "success", dot: "bg-success" },
  rejected: { label: "Rejected", variant: "destructive", dot: "bg-destructive" },
  on_hold: { label: "On Hold", variant: "secondary", dot: "bg-muted-foreground" },
}

interface StatusBadgeProps {
  status: PipelineStage | string
  showDot?: boolean
  size?: "default" | "sm" | "lg"
  className?: string
}

function StatusBadge({
  status,
  showDot = true,
  size = "default",
  className,
}: StatusBadgeProps) {
  const config = stageConfig[status as PipelineStage] ?? {
    label: status,
    variant: "secondary" as const,
    dot: "bg-muted-foreground",
  }

  return (
    <Badge variant={config.variant} size={size} className={cn("gap-1.5", className)}>
      {showDot && (
        <span className={cn("size-1.5 shrink-0 rounded-full", config.dot)} />
      )}
      {config.label}
    </Badge>
  )
}

export { StatusBadge, stageConfig }
