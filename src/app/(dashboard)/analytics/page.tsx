import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AnalyticsPage } from "@/features/analytics/components/analytics-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.analytics");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function AnalyticsRoutePage() {
  return <AnalyticsPage />;
}
