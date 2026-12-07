import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PipelinePage } from "@/features/pipeline";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.pipeline");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function PipelineRoutePage() {
  return <PipelinePage />;
}
