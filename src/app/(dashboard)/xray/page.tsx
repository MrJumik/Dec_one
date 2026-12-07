import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PermissionGuard } from "@/features/auth/guards/permission-guard";
import { XRayPage } from "@/features/xray";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.xray");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function Page() {
  return (
    <PermissionGuard permissions={["use_xray"]}>
      <XRayPage />
    </PermissionGuard>
  );
}
