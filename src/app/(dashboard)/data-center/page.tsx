import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { DataCenterPage } from "@/features/data-center";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.dataCenter");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function DataCenterRoutePage() {
  return <DataCenterPage />;
}
