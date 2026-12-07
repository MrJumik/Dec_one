import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CalendarConnectionsSettingsPage } from "@/features/calendar/components/calendar-connections-settings-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.calendarSettings");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function Page() {
  return <CalendarConnectionsSettingsPage />;
}
