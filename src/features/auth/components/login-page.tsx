"use client";

import { useTranslations } from "next-intl";

import { LoginBrandPanel } from "./login-brand-panel";
import { LoginForm } from "./login-form";

function LoginPage() {
  const t = useTranslations("auth.login");

  return (
    <div className="min-h-screen bg-[#111111]">
      <div className="grid min-h-screen lg:grid-cols-[45fr_55fr]">
        <LoginBrandPanel />

        <main
          className="flex items-center justify-center px-6 py-12 md:px-10 md:py-16 lg:px-16 xl:px-20"
          aria-label={t("mainAria")}
        >
          <LoginForm />
        </main>
      </div>
    </div>
  );
}

export { LoginPage };
