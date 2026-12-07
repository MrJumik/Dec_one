"use client";

import { usePathname } from "next/navigation";
import { MenuIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Breadcrumb } from "@/components/layout/breadcrumb";
import { NotificationButton } from "@/components/layout/notification-button";
import { SearchBar, SearchIconButton } from "@/components/layout/search-bar";
import { UserMenu } from "@/components/layout/user-menu";
import { LanguageSelector } from "@/components/shared/language-selector";
import { Badge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/icon-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useActiveBase } from "@/features/candidates/hooks/use-active-base";
import { useRole } from "@/features/auth/context/role-context";
import { usePageTitle } from "@/i18n/hooks/use-page-title";
import { useRoleLabel } from "@/i18n/hooks/use-role-label";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useThemePreference } from "@/hooks/use-theme-preference";
import { useSidebarStore } from "@/stores/sidebar.store";
import { cn } from "@/lib/utils";

function Topbar() {
  const pathname = usePathname();
  const pageTitle = usePageTitle(pathname);
  const { role } = useRole();
  const roleLabel = useRoleLabel(role);
  const isMobile = useMediaQuery("(max-width: 767px)");
  const { toggleMobileOpen } = useSidebarStore();
  const tLayout = useTranslations("layout");
  const tCommon = useTranslations("common");
  const tBases = useTranslations("candidateBases");
  const tFilters = useTranslations("filters");
  const { activeBase, accessibleBases, setActiveBase } = useActiveBase();
  const { isLight, toggleTheme } = useThemePreference();

  return (
    <header
      className={cn(
        "sticky top-0 z-[var(--z-header)] flex h-16 shrink-0 items-center gap-2 border-b border-border bg-background/80 px-4 backdrop-blur-xl sm:h-[68px] sm:px-6 md:gap-4 lg:h-[72px] lg:px-8"
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
        {isMobile && (
          <IconButton
            variant="ghost"
            aria-label={tCommon("aria.openNavigation")}
            className="size-10 shrink-0 rounded-xl text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            onClick={toggleMobileOpen}
          >
            <MenuIcon className="size-5" />
          </IconButton>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="min-w-0 truncate text-base font-bold tracking-tight text-foreground sm:text-lg lg:text-xl">
              {pageTitle}
            </h1>
            {roleLabel ? (
              <Badge
                variant="secondary"
                className="hidden shrink-0 text-[10px] font-medium uppercase tracking-wide lg:inline-flex"
              >
                {roleLabel}
              </Badge>
            ) : null}
          </div>
          <div className="mt-0.5 hidden min-w-0 max-w-[180px] overflow-hidden md:block lg:max-w-none">
            <Breadcrumb />
          </div>
        </div>
      </div>

      <div className="hidden min-w-0 flex-1 justify-center xl:flex">
        <SearchBar className="max-w-md" />
      </div>

      <div className="flex shrink-0 items-center gap-1 md:gap-1.5 lg:gap-2">
        <SearchIconButton className="md:hidden" />

        {accessibleBases.length > 0 && (
          <div className="hidden sm:block">
            <Select
              value={activeBase ?? "all"}
              onValueChange={(value) => {
                if (value) setActiveBase(value);
              }}
            >
              <SelectTrigger
                aria-label={tLayout("activeBaseAria")}
                className="h-9 w-[118px] rounded-xl sm:h-10 lg:w-[170px]"
              >
                <SelectValue placeholder={tLayout("activeBase")}>
                  {activeBase === "all" || !activeBase
                    ? tFilters("allBases")
                    : tBases(`names.${activeBase}` as never)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{tBases("all")}</SelectItem>
                {accessibleBases.map((base) => (
                  <SelectItem key={base.id} value={base.id}>
                    {tBases(`names.${base.id}` as never)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <SearchBar className="hidden max-w-[160px] md:flex lg:max-w-[200px] xl:hidden" />

        <NotificationButton />

        <IconButton
          variant="ghost"
          aria-label={isLight ? tLayout("switchToDarkTheme") : tLayout("switchToLightTheme")}
          className="hidden size-10 rounded-xl text-muted-foreground hover:bg-muted/60 hover:text-foreground sm:inline-flex"
          onClick={toggleTheme}
        >
          {isLight ? <MoonIcon className="size-[18px]" /> : <SunIcon className="size-[18px]" />}
        </IconButton>

        <LanguageSelector className="hidden space-y-0 lg:block" triggerClassName="h-10 w-[112px] xl:w-[120px]" />

        <UserMenu />
      </div>
    </header>
  );
}

export { Topbar };
