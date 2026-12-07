import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { SystemAuditPage } from "@/features/tech-admin";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.systemAudit");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function SystemAuditRoutePage() {
  return <SystemAuditPage />;
}
