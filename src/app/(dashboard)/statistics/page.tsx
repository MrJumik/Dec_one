import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { StatisticsPage } from "@/features/statistics/components/statistics-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.statistics");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function StatisticsRoutePage() {
  return <StatisticsPage />;
}
