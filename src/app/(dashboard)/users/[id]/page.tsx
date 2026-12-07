import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { UserDetailPage } from "@/features/users";

interface UserDetailRoutePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.userDetail");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function UserDetailRoutePage({ params }: UserDetailRoutePageProps) {
  const { id } = await params;
  return <UserDetailPage userId={id} />;
}
