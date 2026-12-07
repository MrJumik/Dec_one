import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { SystemRolesPage } from "@/features/tech-admin";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.systemRoles");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function SystemRolesRoutePage() {
  return <SystemRolesPage />;
}
