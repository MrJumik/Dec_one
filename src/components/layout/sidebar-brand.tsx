"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { BrandMark } from "@/components/brand/brand-mark";
import { SITE_CONFIG } from "@/config/site";
import { useRole } from "@/features/auth/context/role-context";
import { getDefaultRouteForRole } from "@/features/auth/utils/home-route";
import { cn } from "@/lib/utils";

interface SidebarBrandProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

function SidebarBrand({ collapsed = false, onNavigate }: SidebarBrandProps) {
  const prefersReducedMotion = useReducedMotion();
  const tLayout = useTranslations("layout");
  const { role } = useRole();
  const homeHref = getDefaultRouteForRole(role);

  return (
    <Link
      href={homeHref}
      onClick={onNavigate}
      className={cn(
        "group flex rounded-xl outline-none transition-colors duration-200",
        "hover:bg-sidebar-accent/40",
        "focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
        collapsed ? "justify-center p-1.5" : "items-center gap-3 p-2"
      )}
      aria-label={tLayout("homeAria", { name: SITE_CONFIG.name })}
    >
      <motion.div
        whileHover={prefersReducedMotion ? undefined : { scale: 1.04, y: -1 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
        className={cn(
          "transition-[border-color,box-shadow] duration-200",
          "group-hover:[&>div]:border-primary/25"
        )}
      >
        <BrandMark size={collapsed ? "sm" : "md"} />
      </motion.div>

      {!collapsed ? (
        <div className="min-w-0 leading-none">
          <p className="text-[15px] font-semibold tracking-tight text-foreground">
            {SITE_CONFIG.name}
          </p>
          <p className="mt-1.5 text-[11px] font-normal tracking-wide text-muted-foreground">
            {tLayout("productTagline")}
          </p>
        </div>
      ) : null}
    </Link>
  );
}

export { SidebarBrand };
