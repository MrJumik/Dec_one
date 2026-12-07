"use client";

import { PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

interface UsersHeaderProps {
  onCreateUser: () => void;
}

function UsersHeader({ onCreateUser }: UsersHeaderProps) {
  const t = useTranslations("users");

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h2>
        <p className="text-sm font-normal text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Button size="sm" className="rounded-xl" onClick={onCreateUser}>
        <PlusIcon className="size-4" aria-hidden />
        {t("createUser")}
      </Button>
    </div>
  );
}

export { UsersHeader };
