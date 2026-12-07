import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CalendarPage } from "@/features/calendar/components/calendar-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.calendar");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function CalendarRoutePage() {
  return <CalendarPage />;
}
