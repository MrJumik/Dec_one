import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { TasksPage } from "@/features/tasks";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.tasks");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function TasksRoutePage() {
  return <TasksPage />;
}
