import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ActivityFeedPage } from "@/features/activity-feed";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.activityFeed");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function Page() {
  return <ActivityFeedPage />;
}
