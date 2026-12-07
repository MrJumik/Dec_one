import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { NotificationsPage } from "@/features/notifications";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.notifications");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function NotificationsRoutePage() {
  return <NotificationsPage />;
}
