import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

interface ProgressBadgeProps {
  value: number
  max?: number
  label?: string
  showPercentage?: boolean
  size?: "default" | "sm" | "lg"
  className?: string
}

function ProgressBadge({
  value,
  max = 100,
  label,
  showPercentage = true,
  size = "default",
  className,
}: ProgressBadgeProps) {
  const percentage = Math.min(100, Math.max(0, Math.round((value / max) * 100)))

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-2">
        {label && (
          <Badge variant="secondary" size={size}>
            {label}
          </Badge>
        )}
        {showPercentage && (
          <span className="text-xs font-medium text-muted-foreground">
            {percentage}%
          </span>
        )}
      </div>
      <Progress value={value} max={max} className="h-1.5" />
    </div>
  )
}

export { ProgressBadge }
