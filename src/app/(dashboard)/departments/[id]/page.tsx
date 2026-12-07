import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { DepartmentPlaceholderPage } from "@/features/global-search/components/department-placeholder-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.department");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function DepartmentRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DepartmentPlaceholderPage departmentId={id} />;
}
