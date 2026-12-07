"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useProfileStore } from "@/features/profile/stores/profile.store";
import { useAuth } from "@/features/auth/context/authentication-context";
import { type AppLocale, persistLocale } from "@/i18n/locale";
import { cn } from "@/lib/utils";

interface LanguageSelectorProps {
  className?: string;
  triggerClassName?: string;
}

function LanguageSelector({ className, triggerClassName }: LanguageSelectorProps) {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const t = useTranslations("enums.language");
  const { user } = useAuth();
  const updateProfile = useProfileStore((state) => state.updateProfile);

  const handleChange = (nextLocale: string | null) => {
    if (!nextLocale || nextLocale === locale) {
      return;
    }

    const resolved = nextLocale as AppLocale;
    persistLocale(resolved);

    if (user) {
      updateProfile(user.id, {
        preferences: { language: resolved },
      });
    }

    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div className={cn("space-y-2", className)}>
      <Select value={locale} onValueChange={handleChange} disabled={isPending}>
        <SelectTrigger className={cn("rounded-xl", triggerClassName)}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="uk">{t("uk")}</SelectItem>
          <SelectItem value="en">{t("en")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

export { LanguageSelector };
