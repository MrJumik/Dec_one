import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PositionsPage } from "@/features/positions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.positions");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function PositionsRoutePage() {
  return <PositionsPage />;
}
