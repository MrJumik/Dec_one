"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { Spinner } from "@/components/ui/spinner";
import { ROUTES } from "@/lib/constants/routes";
import { useAuth } from "@/features/auth/context/authentication-context";
import { isPublicRoute } from "@/features/auth/utils/route-access";

interface AuthGuardProps {
  children: ReactNode;
  fallback?: ReactNode;
}

function AuthGuardFallback() {
  const t = useTranslations("auth.guard");

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <Spinner className="size-8 text-primary" />
        <p className="text-sm text-muted-foreground">{t("checkingSession")}</p>
      </div>
    </div>
  );
}

function AuthGuard({ children, fallback }: AuthGuardProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (isLoading || isAuthenticated || isPublicRoute(pathname)) {
      return;
    }

    const callbackUrl = searchParams.get("callbackUrl") ?? pathname;
    const loginUrl = `${ROUTES.LOGIN}?callbackUrl=${encodeURIComponent(callbackUrl)}`;
    router.replace(loginUrl);
  }, [isAuthenticated, isLoading, pathname, router, searchParams]);

  if (isLoading) {
    return fallback ?? <AuthGuardFallback />;
  }

  if (!isAuthenticated) {
    return fallback ?? <AuthGuardFallback />;
  }

  return children;
}

export { AuthGuard, AuthGuardFallback };
