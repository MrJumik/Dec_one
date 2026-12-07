import type { ComponentProps } from "react"

import { Badge } from "@/components/ui/badge"
import type { UserRole } from "@/lib/design-tokens"

const roleConfig: Record<
  UserRole,
  { label: string; variant: ComponentProps<typeof Badge>["variant"] }
> = {
  admin: { label: "Admin", variant: "default" },
  super_admin: { label: "Super Administrator", variant: "secondary" },
  team_lead: { label: "Team Lead", variant: "purple" },
  recruiter: { label: "Recruiter", variant: "info" },
  hiring_manager: { label: "Hiring Manager", variant: "warning" },
}

interface RoleBadgeProps {
  role: UserRole
  size?: "default" | "sm" | "lg"
  className?: string
}

function RoleBadge({ role, size = "default", className }: RoleBadgeProps) {
  const config = roleConfig[role]

  return (
    <Badge variant={config.variant} size={size} className={className}>
      {config.label}
    </Badge>
  )
}

export { RoleBadge, roleConfig }
