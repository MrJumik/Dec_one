import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { SettingsPage } from "@/features/settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.settings");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function Page() {
  return <SettingsPage />;
}
