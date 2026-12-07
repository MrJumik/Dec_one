import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CandidatesPage } from "@/features/candidates";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.candidates");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function CandidatesRoutePage() {
  return <CandidatesPage />;
}
