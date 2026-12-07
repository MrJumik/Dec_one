"use client";

import { LogOutIcon, SettingsIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/features/auth/context/authentication-context";
import { useRole } from "@/features/auth/context/role-context";
import { useRoleLabel } from "@/i18n/hooks/use-role-label";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

interface UserMenuProps {
  className?: string;
}

function UserMenu({ className }: UserMenuProps) {
  const { user, signOut, isLoading } = useAuth();
  const { role } = useRole();
  const roleLabel = useRoleLabel(role);
  const tNavigation = useTranslations("navigation");
  const tCommon = useTranslations("common");

  if (!user) {
    return null;
  }

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex items-center gap-2.5 rounded-xl p-1.5 transition-colors duration-200 outline-none",
          "hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className
        )}
        aria-label={tCommon("aria.userMenu")}
      >
        <UserAvatar user={user} size="sm" />
        <div className="hidden min-w-0 lg:block">
          <span className="block max-w-[120px] truncate text-sm font-medium text-foreground">
            {user.fullName}
          </span>
          {roleLabel ? (
            <span className="block truncate text-[11px] font-medium text-muted-foreground">
              {roleLabel}
            </span>
          ) : null}
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-foreground">{user.fullName}</span>
              <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
              {roleLabel ? (
                <Badge variant="secondary" className="w-fit text-[10px] font-medium uppercase tracking-wide">
                  {roleLabel}
                </Badge>
              ) : null}
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem render={<Link href={ROUTES.PROFILE} />}>
            <UserIcon className="size-4" />
            {tNavigation("myProfile")}
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href={ROUTES.SETTINGS} />}>
            <SettingsIcon className="size-4" />
            {tNavigation("settings")}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={isLoading}
          onClick={() => void handleSignOut()}
        >
          <LogOutIcon className="size-4" />
          {tCommon("actions.logOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { UserMenu };
