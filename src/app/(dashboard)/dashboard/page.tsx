import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { DashboardPage } from "@/features/dashboard";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.dashboard");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function DashboardRoutePage() {
  return <DashboardPage />;
}
