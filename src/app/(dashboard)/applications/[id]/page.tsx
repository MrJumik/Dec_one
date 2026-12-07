import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { ApplicationDetailPage } from "@/features/applications";
import { fetchApplicationByIdServer } from "@/features/applications/services/application.server.service";

interface ApplicationDetailRouteProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ApplicationDetailRouteProps): Promise<Metadata> {
  const { id } = await params;
  const t = await getTranslations("metadata.applicationDetail");
  const application = await fetchApplicationByIdServer(id);

  if (!application) {
    return { title: t("fallback") };
  }

  return {
    title: t("title", { name: application.candidateName }),
    description: application.positionTitle,
  };
}

export default async function ApplicationDetailRoutePage({ params }: ApplicationDetailRouteProps) {
  const { id } = await params;
  const application = await fetchApplicationByIdServer(id);

  if (!application) {
    notFound();
  }

  return <ApplicationDetailPage applicationId={id} />;
}
