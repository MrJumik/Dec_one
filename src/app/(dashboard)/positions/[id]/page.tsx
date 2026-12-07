import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { readServerPrincipal } from "@/features/auth/utils/require-api-permission";
import { PositionDetailPage } from "@/features/positions";
import { INITIAL_MOCK_POSITIONS } from "@/features/positions/utils/position-helpers";
import { createServerEntityAccess } from "@/lib/access-control/server-scope";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const position = INITIAL_MOCK_POSITIONS.find((p) => p.id === id);
  const t = await getTranslations("metadata.positionDetail");

  return {
    title: position ? t("title", { name: position.name }) : t("fallback"),
  };
}

export default async function PositionDetailRoutePage({ params }: Props) {
  const { id } = await params;
  const auth = await readServerPrincipal();
  if (!auth.ok) {
    notFound();
  }

  const access = await createServerEntityAccess(auth.principal);
  if (!access.canAccessPosition(id)) {
    notFound();
  }

  return <PositionDetailPage positionId={id} />;
}
