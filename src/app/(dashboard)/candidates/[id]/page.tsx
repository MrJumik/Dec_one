import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CandidateProfilePage } from "@/features/candidates/components/profile/candidate-profile-page";
import { getAnalyticsProcessRules } from "@/features/analytics/services/analytics-process-rules.service";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await params;
  const t = await getTranslations("metadata.candidateDetail");

  return {
    title: t("fallback"),
  };
}

export default async function CandidateDetailRoutePage({ params }: Props) {
  const { id } = await params;
  const processRules = await getAnalyticsProcessRules();
  return <CandidateProfilePage candidateId={id} processRules={processRules} />;
}
