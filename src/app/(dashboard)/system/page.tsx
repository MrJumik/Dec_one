import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { TechAdminDashboard } from "@/features/tech-admin";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.system");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function SystemRoutePage() {
  return <TechAdminDashboard />;
}
