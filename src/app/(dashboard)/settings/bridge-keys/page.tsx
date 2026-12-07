import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PermissionGuard } from "@/features/auth/guards/permission-guard";
import { BridgeKeysSettingsPage } from "@/features/bridge";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.bridgeKeys");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function Page() {
  return (
    <PermissionGuard permissions={["use_bridge", "manage_integrations"]} mode="any">
      <BridgeKeysSettingsPage />
    </PermissionGuard>
  );
}
