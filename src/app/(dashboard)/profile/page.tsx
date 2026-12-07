import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ProfilePage } from "@/features/profile";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.profile");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function Page() {
  return <ProfilePage />;
}
