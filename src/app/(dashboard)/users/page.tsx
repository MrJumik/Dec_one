import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { UsersPage } from "@/features/users";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.users");

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default function UsersRoutePage() {
  return <UsersPage />;
}
