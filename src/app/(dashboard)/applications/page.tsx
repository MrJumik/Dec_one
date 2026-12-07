import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ApplicationsPage } from "@/features/applications";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.applications");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function ApplicationsRoutePage() {
  return <ApplicationsPage />;
}
