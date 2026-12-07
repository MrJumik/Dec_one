import type { LucideIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface EmptyCardProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

function EmptyCard({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyCardProps) {
  return (
    <Card className={cn("border-dashed", className)}>
      <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center">
        {Icon && (
          <div className="flex size-12 items-center justify-center rounded-2xl bg-muted">
            <Icon className="size-6 text-muted-foreground" />
          </div>
        )}
        <div className="space-y-1">
          <h3 className="text-base font-medium">{title}</h3>
          {description && (
            <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {action}
      </CardContent>
    </Card>
  )
}

export { EmptyCard }
