import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { RecruiterPlaceholderPage } from "@/features/global-search/components/recruiter-placeholder-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.recruiter");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function RecruiterRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RecruiterPlaceholderPage recruiterId={id} />;
}
