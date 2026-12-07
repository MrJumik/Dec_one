import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LoginPage } from "@/features/auth";
import { Spinner } from "@/components/ui/spinner";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.login");

  return {
    title: t("title"),
    description: t("description"),
  };
}

function LoginPageFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#111111]">
      <Spinner className="size-8 text-primary" />
    </div>
  );
}

export default function LoginRoutePage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginPage />
    </Suspense>
  );
}
