import { Suspense } from "react";

import { AppLayout } from "@/components/layout/app-layout";
import { Spinner } from "@/components/ui/spinner";
import { AuthGuard } from "@/features/auth/guards/auth-guard";
import { RouteAccessGuard } from "@/features/auth/guards/route-access-guard";

function DashboardGuardFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Spinner className="size-8 text-primary" />
    </div>
  );
}

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardGuardFallback />}>
      <AuthGuard>
        <AppLayout>
          <RouteAccessGuard>{children}</RouteAccessGuard>
        </AppLayout>
      </AuthGuard>
    </Suspense>
  );
}
