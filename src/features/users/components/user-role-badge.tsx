"use client";

import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { SYSTEM_ROLE_IDS, type Role, type SystemRole } from "@/features/auth/types/auth.types";
import { useAccessControlStore } from "@/lib/access-control/store";
import { cn } from "@/lib/utils";

const ROLE_VARIANTS: Partial<Record<SystemRole, string>> = {
  admin: "border-violet-500/30 bg-violet-500/10 text-violet-400",
  super_admin: "border-slate-400/30 bg-slate-500/10 text-slate-300",
  team_lead: "border-primary/30 bg-primary/10 text-primary",
  recruiter: "border-sky-500/30 bg-sky-500/10 text-sky-400",
  hiring_manager: "border-amber-500/30 bg-amber-500/10 text-amber-400",
};

interface UserRoleBadgeProps {
  role: Role;
  className?: string;
}

function UserRoleBadge({ role, className }: UserRoleBadgeProps) {
  const t = useTranslations("auth.roles");
  const roleRecord = useAccessControlStore((state) =>
    state.roles.find((entry) => entry.id === role)
  );

  const isSystemRole = SYSTEM_ROLE_IDS.some((id) => id === role);
  const label = isSystemRole ? t(role as SystemRole) : (roleRecord?.name ?? role);
  const variant = isSystemRole
    ? ROLE_VARIANTS[role as SystemRole]
    : "border-primary/30 bg-primary/10 text-primary";

  return (
    <Badge
      variant="outline"
      className={cn("rounded-md px-2 py-0.5 text-[11px] font-medium", variant, className)}
    >
      {label}
    </Badge>
  );
}

export { UserRoleBadge };
