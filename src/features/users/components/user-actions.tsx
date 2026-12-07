"use client";

import {
  EyeIcon,
  KeyRoundIcon,
  MoreHorizontalIcon,
  PencilIcon,
  UserRoundSearchIcon,
  UserXIcon,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ImpersonationDialog,
  useImpersonationController,
} from "@/features/users/components/impersonate-user";
import { isProtectedRole } from "@/features/auth/types/auth.types";
import type { ManagedUser } from "@/features/users/types/user.types";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

interface UserActionsProps {
  user: ManagedUser;
  onEdit: (user: ManagedUser) => void;
  onDeactivate: (user: ManagedUser) => void;
  onResetPassword: (user: ManagedUser) => void;
  className?: string;
}

function UserActions({
  user,
  onEdit,
  onDeactivate,
  onResetPassword,
  className,
}: UserActionsProps) {
  const t = useTranslations("impersonation.action");
  const tUsers = useTranslations("users");
  const tActions = useTranslations("common.actions");
  const impersonation = useImpersonationController(user);

  const isInactive = user.status === "inactive";
  const isProtected = isProtectedRole(user.role);

  return (
    <div
      className={cn(
        "flex items-center justify-end opacity-100 transition-opacity duration-150 md:opacity-0 md:group-hover/row:opacity-100 md:group-focus-within/row:opacity-100",
        className
      )}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <DropdownMenu>
        <DropdownMenuTrigger
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
          aria-label={tUsers("row.actionsAria", { name: user.fullName })}
        >
          <MoreHorizontalIcon className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem render={<Link href={ROUTES.USER(user.id)} />}>
            <EyeIcon className="size-4" />
            {tUsers("actions.viewDetails")}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={isProtected} onClick={() => onEdit(user)}>
            <PencilIcon className="size-4" />
            {tActions("edit")}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            disabled={isInactive || isProtected}
            onClick={() => onDeactivate(user)}
          >
            <UserXIcon className="size-4" />
            {tUsers("dialogs.deactivate.confirm")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={isProtected} onClick={() => onResetPassword(user)}>
            <KeyRoundIcon className="size-4" />
            {tUsers("detail.security.resetPassword.title")}
          </DropdownMenuItem>
          {impersonation.canImpersonate ? (
            <DropdownMenuItem onSelect={() => impersonation.setOpen(true)}>
              <UserRoundSearchIcon className="size-4" />
              {t("menu")}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <ImpersonationDialog controller={impersonation} />
    </div>
  );
}

export { UserActions };
