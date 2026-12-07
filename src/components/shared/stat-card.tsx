import { TrendingDownIcon, TrendingUpIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface StatCardProps {
  label: string
  value: string | number
  trend?: {
    value: string
    direction: "up" | "down" | "neutral"
  }
  icon?: React.ReactNode
  className?: string
}

function StatCard({ label, value, trend, icon, className }: StatCardProps) {
  return (
    <Card className={cn("p-4", className)}>
      <CardContent className="space-y-3 p-0">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">{label}</p>
          {icon && (
            <div className="text-muted-foreground [&_svg]:size-4">{icon}</div>
          )}
        </div>
        <p className="text-3xl font-bold tracking-tight">{value}</p>
        {trend && (
          <div
            className={cn(
              "inline-flex items-center gap-1 text-xs font-medium",
              trend.direction === "up" && "text-success",
              trend.direction === "down" && "text-destructive",
              trend.direction === "neutral" && "text-muted-foreground"
            )}
          >
            {trend.direction === "up" && <TrendingUpIcon className="size-3" />}
            {trend.direction === "down" && <TrendingDownIcon className="size-3" />}
            {trend.value}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export { StatCard }
