import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CandidateFieldsSettingsPage } from "@/features/candidate-fields";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.candidateFields");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function Page() {
  return <CandidateFieldsSettingsPage />;
}
