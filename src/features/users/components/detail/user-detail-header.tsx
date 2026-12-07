"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ImpersonateUserButton } from "@/features/users/components/impersonate-user";
import { UserRoleBadge } from "@/features/users/components/user-role-badge";
import { UserStatusBadge } from "@/features/users/components/user-status-badge";
import type { ManagedUser } from "@/features/users/types/user.types";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

interface UserDetailHeaderProps {
  user: ManagedUser;
}

function UserDetailHeader({ user }: UserDetailHeaderProps) {
  const t = useTranslations("users.detail");

  return (
    <div className="space-y-5">
      <Button
        variant="ghost"
        size="sm"
        className="h-9 rounded-xl px-2 text-muted-foreground hover:text-foreground"
        render={<Link href={ROUTES.USERS} />}
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        {t("header.backToUsers")}
      </Button>

      <div className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card/60 p-5 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="size-14 rounded-2xl">
            <AvatarFallback
              className={cn("rounded-2xl text-base font-semibold", user.avatarColor)}
            >
              {user.initials}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                {user.fullName}
              </h2>
              <UserRoleBadge role={user.role} />
              <UserStatusBadge status={user.status} />
            </div>
            <p className="text-sm text-muted-foreground">{user.email}</p>
            <p className="text-sm text-muted-foreground">
              {user.department}
              {user.teamLead ? ` · ${t("header.teamLead", { name: user.teamLead })}` : ""}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <ImpersonateUserButton user={user} />
        </div>
      </div>
    </div>
  );
}

export { UserDetailHeader };
