"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

import {
  Breadcrumb as BreadcrumbRoot,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useBreadcrumbs } from "@/i18n/hooks/use-page-title";

function Breadcrumb() {
  const pathname = usePathname();
  const segments = useBreadcrumbs(pathname);

  if (segments.length <= 1) {
    return null;
  }

  return (
    <BreadcrumbRoot className="min-w-0">
      <BreadcrumbList className="min-w-0 flex-nowrap overflow-hidden">
        {segments.map((segment, index) => {
          const isLast = index === segments.length - 1;

          return (
            <span key={`${segment.label}-${index}`} className="contents">
              <BreadcrumbItem className="min-w-0">
                {isLast || !segment.href ? (
                  <BreadcrumbPage className="truncate">{segment.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink
                    className="truncate"
                    render={<Link href={segment.href} />}
                  >
                    {segment.label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator />}
            </span>
          );
        })}
      </BreadcrumbList>
    </BreadcrumbRoot>
  );
}

export { Breadcrumb };
