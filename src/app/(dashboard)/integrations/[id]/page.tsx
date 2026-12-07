import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  GoogleSheetsIntegrationPage,
  IntegrationDetailPage,
} from "@/features/integrations";
import { INTEGRATION_CATALOG } from "@/features/integrations/constants/integration-catalog";
import type { IntegrationId } from "@/features/integrations/types/integration.types";

interface IntegrationDetailRouteProps {
  params: Promise<{ id: string }>;
}

function isIntegrationId(value: string): value is IntegrationId {
  return INTEGRATION_CATALOG.some((item) => item.id === value);
}

export async function generateMetadata({ params }: IntegrationDetailRouteProps): Promise<Metadata> {
  const { id } = await params;
  const t = await getTranslations("metadata.integrationDetail");
  const catalogItem = INTEGRATION_CATALOG.find((item) => item.id === id);

  if (!catalogItem) {
    return { title: t("fallback") };
  }

  const tIntegrations = await getTranslations("integrations");
  const name = tIntegrations(catalogItem.nameKey);

  return {
    title: t("title", { name }),
    description: tIntegrations(catalogItem.descriptionKey),
  };
}

export default async function IntegrationDetailRoutePage({ params }: IntegrationDetailRouteProps) {
  const { id } = await params;

  if (!isIntegrationId(id)) {
    notFound();
  }

  if (id === "google-sheets") {
    return <GoogleSheetsIntegrationPage />;
  }

  return <IntegrationDetailPage integrationId={id} />;
}
