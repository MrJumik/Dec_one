"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ROUTES } from "@/lib/constants/routes";
import { IMPERSONATION_STORAGE_KEY } from "@/lib/auth/session-token-types";

function ImpersonationEnterContent() {
  const t = useTranslations("impersonation.enter");
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenId = searchParams.get("token");
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!tokenId || started.current) {
      return;
    }
    started.current = true;

    void (async () => {
      try {
        const response = await fetch("/api/impersonation/exchange", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tokenId }),
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error("Exchange failed");
        }

        const data = (await response.json()) as { token: string };
        window.sessionStorage.setItem(IMPERSONATION_STORAGE_KEY, data.token);
        // Full navigation remounts the provider so it can load the transient
        // session before any page (for example the Super Admin dashboard guard)
        // reads the shared actor session from storage.
        window.location.assign(ROUTES.DASHBOARD);
      } catch {
        setFailed(true);
      }
    })();
  }, [tokenId]);

  if (!tokenId || failed) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <h1 className="text-xl font-semibold text-foreground">{t("errorTitle")}</h1>
        <Button variant="outline" onClick={() => router.push(ROUTES.DASHBOARD)}>
          {t("back")}
        </Button>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <Spinner className="size-8 text-primary" />
      <h1 className="text-xl font-semibold text-foreground">{t("title")}</h1>
      <p className="text-sm text-muted-foreground">{t("description")}</p>
    </main>
  );
}

export default function ImpersonationEnterPage() {
  return (
    <Suspense fallback={null}>
      <ImpersonationEnterContent />
    </Suspense>
  );
}
