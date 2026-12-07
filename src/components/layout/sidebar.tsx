"use client";

import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { LogOutIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarItem } from "@/components/layout/sidebar-item";
import { SidebarBrand } from "@/components/layout/sidebar-brand";
import { useNavigationItems } from "@/features/auth/hooks/use-navigation-items";
import { useAuth } from "@/features/auth/context/authentication-context";
import { useRole } from "@/features/auth/context/role-context";
import { useRoleLabel } from "@/i18n/hooks/use-role-label";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useSidebarStore } from "@/stores/sidebar.store";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";

const SIDEBAR_WIDTH = 280;
const SIDEBAR_COLLAPSED_WIDTH = 64;

interface SidebarContentProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

function SidebarContent({ collapsed = false, onNavigate }: SidebarContentProps) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { role } = useRole();
  const roleLabel = useRoleLabel(role);
  const navigationItems = useNavigationItems();
  const tCommon = useTranslations("common");

  if (!user) {
    return null;
  }

  return (
    <div className="flex h-full flex-col">
      <div className={cn("shrink-0 px-4 pt-6 pb-5", collapsed && "px-2")}>
        <SidebarBrand collapsed={collapsed} onNavigate={onNavigate} />
      </div>

      <Separator className="bg-border" />

      <ScrollArea className="min-h-0 flex-1 overscroll-contain px-3 py-4">
        <nav aria-label={tCommon("aria.mainNavigation")}>
          <ul className="space-y-1">
            {navigationItems.map((item) => {
              const isActive =
                item.href === ROUTES.SYSTEM
                  ? pathname === ROUTES.SYSTEM
                  : pathname === item.href ||
                    (item.href !== ROUTES.DASHBOARD && pathname.startsWith(`${item.href}/`));

              return (
                <li key={item.href}>
                  <SidebarItem
                    href={item.href}
                    icon={item.icon}
                    label={item.title}
                    isActive={isActive}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                </li>
              );
            })}
          </ul>
        </nav>
      </ScrollArea>

      <div className={cn("mt-auto shrink-0 border-t border-border p-4", collapsed && "p-2")}>
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl p-2",
            collapsed && "flex-col justify-center p-1.5"
          )}
        >
          <UserAvatar user={user} size={collapsed ? "sm" : "default"} />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {user.fullName}
              </p>
              <p className="truncate text-xs font-normal text-muted-foreground">
                {roleLabel}
              </p>
            </div>
          )}
        </div>

        <Button
          variant="ghost"
          className={cn(
            "mt-2 w-full justify-start gap-2 rounded-xl text-sm font-medium text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
            collapsed && "size-10 justify-center px-0"
          )}
          aria-label={tCommon("actions.logOut")}
          onClick={() => void signOut()}
        >
          <LogOutIcon className="size-4 shrink-0" />
          {!collapsed && tCommon("actions.logOut")}
        </Button>
      </div>
    </div>
  );
}

function Sidebar() {
  const prefersReducedMotion = useReducedMotion();
  const pathname = usePathname();
  const isMobile = useMediaQuery("(max-width: 767px)");
  const isTablet = useMediaQuery("(min-width: 768px) and (max-width: 1023px)");
  const { isMobileOpen, setMobileOpen } = useSidebarStore();
  const tCommon = useTranslations("common");

  const collapsed = isTablet;
  const width = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;

  if (isMobile) {
    return (
      <Sheet open={isMobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton
          className="w-[280px] border-border bg-sidebar p-0 sm:max-w-[280px]"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>{tCommon("aria.navigation")}</SheetTitle>
          </SheetHeader>
          <TooltipProvider delay={300}>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </TooltipProvider>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <TooltipProvider delay={300}>
      <motion.aside
        key={pathname}
        initial={prefersReducedMotion ? false : { opacity: 0.98 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-y-0 left-0 z-[var(--z-sidebar)] hidden border-r border-border bg-sidebar md:flex md:flex-col"
        style={{ width }}
        aria-label={tCommon("aria.navigation")}
      >
        <SidebarContent collapsed={collapsed} />
      </motion.aside>
    </TooltipProvider>
  );
}

export { Sidebar, SIDEBAR_WIDTH, SIDEBAR_COLLAPSED_WIDTH };
