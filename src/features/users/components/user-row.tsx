"use client";

import Link from "next/link";
import { format, parseISO } from "date-fns";
import { useTranslations } from "next-intl";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DataTableCell, DataTableRow } from "@/components/shared/data-table";
import { UserActions } from "@/features/users/components/user-actions";
import { UserRoleBadge } from "@/features/users/components/user-role-badge";
import { UserStatusBadge } from "@/features/users/components/user-status-badge";
import type { ManagedUser } from "@/features/users/types/user.types";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

interface UserRowProps {
  user: ManagedUser;
  onEdit: (user: ManagedUser) => void;
  onDeactivate: (user: ManagedUser) => void;
  onResetPassword: (user: ManagedUser) => void;
}

function formatLastLogin(value: string | null, neverLabel: string): string {
  if (!value) {
    return neverLabel;
  }

  return format(parseISO(value), "MMM d, yyyy · h:mm a");
}

function UserRow({ user, onEdit, onDeactivate, onResetPassword }: UserRowProps) {
  const t = useTranslations("users");
  const tEmpty = useTranslations("common.empty");
  return (
    <DataTableRow className="group/row border-border/60 transition-colors duration-150 hover:bg-muted/40">
      <DataTableCell className="w-12">
        <Avatar className="size-8 rounded-lg">
          <AvatarFallback
            className={cn("rounded-lg text-xs font-semibold", user.avatarColor)}
          >
            {user.initials}
          </AvatarFallback>
        </Avatar>
      </DataTableCell>
      <DataTableCell>
        <Link
          href={ROUTES.USER(user.id)}
          className="font-medium text-foreground transition-colors hover:text-primary"
        >
          {user.fullName}
        </Link>
      </DataTableCell>
      <DataTableCell className="hidden text-muted-foreground lg:table-cell">
        <span className="block max-w-[220px] truncate">{user.email}</span>
      </DataTableCell>
      <DataTableCell>
        <UserRoleBadge role={user.role} />
      </DataTableCell>
      <DataTableCell className="hidden text-muted-foreground md:table-cell">
        {user.department}
      </DataTableCell>
      <DataTableCell className="hidden text-muted-foreground xl:table-cell">
        {user.teamLead ?? tEmpty("emDash")}
      </DataTableCell>
      <DataTableCell>
        <UserStatusBadge status={user.status} />
      </DataTableCell>
      <DataTableCell className="hidden text-muted-foreground 2xl:table-cell">
        {formatLastLogin(user.lastLoginAt, t("never"))}
      </DataTableCell>
      <DataTableCell className="text-right">
        <UserActions
          user={user}
          onEdit={onEdit}
          onDeactivate={onDeactivate}
          onResetPassword={onResetPassword}
        />
      </DataTableCell>
    </DataTableRow>
  );
}

export { UserRow };
