"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRightIcon, MailIcon } from "lucide-react";
import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/shared/password-input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/features/auth/context/authentication-context";
import {
  MOCK_PASSWORD,
  MOCK_USER_ACCOUNTS,
} from "@/features/auth/constants/mock-users";
import { ROLES } from "@/features/auth/constants/roles-permissions";
import { getDefaultRouteForRole } from "@/features/auth/utils/home-route";
import { canAccessRoute } from "@/features/auth/utils/route-access";
import { SITE_CONFIG } from "@/config/site";
import {
  loginButtonClass,
  loginCardClass,
  loginFieldClass,
  loginLabelClass,
} from "@/features/auth/constants/login-styles";
import { fadeInScale } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const APP_VERSION = "0.1.0";

function LoginForm() {
  const prefersReducedMotion = useReducedMotion();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn } = useAuth();
  const tLogin = useTranslations("auth.login");
  const tValidation = useTranslations("auth.validation");
  const tRoles = useTranslations("auth.roles");
  const tCommon = useTranslations("common.actions");

  const loginSchema = useMemo(
    () =>
      z.object({
        email: z
          .string()
          .min(1, tValidation("emailRequired"))
          .email(tValidation("emailInvalid")),
        password: z.string().min(1, tValidation("passwordRequired")),
        rememberMe: z.boolean(),
      }),
    [tValidation]
  );

  type LoginFormValues = z.infer<typeof loginSchema>;

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const session = await signIn({
        email: values.email,
        password: values.password,
        rememberMe: values.rememberMe,
      });

      const callbackUrl = searchParams.get("callbackUrl");
      const home = getDefaultRouteForRole(session.user.role);
      const nextPath =
        callbackUrl && canAccessRoute(session.user.role, callbackUrl)
          ? callbackUrl
          : home;
      router.push(nextPath);
    } catch {
      toast.error(tLogin("invalidCredentials"), {
        description: tLogin("invalidCredentialsHint"),
      });
    }
  };

  return (
    <motion.div
      className="flex w-full max-w-[440px] flex-col"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeInScale}
    >
      <Card className={loginCardClass}>
        <CardContent className="space-y-8 p-8 md:p-10">
          <header className="space-y-2 text-center md:text-left">
            <h2 className="text-[1.75rem] font-bold leading-tight tracking-tight text-white">
              {tLogin("title")}
            </h2>
            <p className="text-base font-normal leading-relaxed text-[#A3A3A3]">
              {tLogin("subtitle")}
            </p>
          </header>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
            aria-label={tLogin("submit")}
            noValidate
          >
            <div className="space-y-2.5">
              <Label htmlFor="email" className={loginLabelClass}>
                {tLogin("email")}
              </Label>
              <div className="relative">
                <MailIcon
                  className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-[#A3A3A3]"
                  aria-hidden
                />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={tLogin("emailPlaceholder")}
                  className={loginFieldClass}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p id="email-error" className="text-sm font-normal text-destructive" role="alert">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="password" className={loginLabelClass}>
                {tLogin("password")}
              </Label>
              <Controller
                name="password"
                control={control}
                render={({ field }) => (
                  <PasswordInput
                    id="password"
                    autoComplete="current-password"
                    placeholder={tLogin("passwordPlaceholder")}
                    inputClassName={loginFieldClass}
                    iconClassName="left-4 size-[18px] text-[#A3A3A3]"
                    toggleClassName="right-2"
                    aria-invalid={!!errors.password}
                    aria-describedby={
                      errors.password ? "password-error" : undefined
                    }
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                  />
                )}
              />
              {errors.password && (
                <p id="password-error" className="text-sm font-normal text-destructive" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-2.5">
                <Controller
                  name="rememberMe"
                  control={control}
                  render={({ field }) => (
                    <Checkbox
                      id="rememberMe"
                      checked={field.value}
                      onCheckedChange={(checked) =>
                        field.onChange(checked === true)
                      }
                      aria-describedby="rememberMe-label"
                    />
                  )}
                />
                <Label
                  id="rememberMe-label"
                  htmlFor="rememberMe"
                  className="cursor-pointer text-sm font-normal normal-case tracking-normal text-[#A3A3A3]"
                >
                  {tLogin("rememberMe")}
                </Label>
              </div>
              <button
                type="button"
                className="text-sm font-normal text-[#A3A3A3] transition-colors duration-200 hover:text-[#FF5A1F] focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-[#FF5A1F]/30 focus-visible:outline-none"
              >
                {tLogin("forgotPassword")}
              </button>
            </div>

            <motion.div
              whileHover={prefersReducedMotion ? undefined : { scale: 1.005 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
              transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            >
              <Button
                type="submit"
                className={cn("w-full", loginButtonClass)}
                disabled={isSubmitting}
                aria-busy={isSubmitting}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isSubmitting ? (
                    <motion.span
                      key="loading"
                      className="inline-flex items-center gap-2"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <Spinner size="sm" className="text-primary-foreground" />
                      {tCommon("signingIn")}
                    </motion.span>
                  ) : (
                    <motion.span
                      key="idle"
                      className="inline-flex items-center gap-2"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      {tLogin("submit")}
                      <ArrowRightIcon className="size-4" aria-hidden />
                    </motion.span>
                  )}
                </AnimatePresence>
              </Button>
            </motion.div>
          </form>

          <div className="relative pt-2">
            <Separator className="bg-white/[0.08]" />
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#1C1C1C]/90 px-3 text-xs font-normal text-[#A3A3A3] backdrop-blur-sm">
              {tLogin("secureAccess")}
            </span>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#A3A3A3]">
              {tLogin("demoAccounts")}
            </p>
            <ul className="mt-3 space-y-2">
              {ROLES.map((role) => {
                const account = MOCK_USER_ACCOUNTS.find(
                  (entry) => entry.user.role === role.id
                );

                if (!account) {
                  return null;
                }

                return (
                  <li
                    key={account.email}
                    className="flex items-center justify-between gap-3 text-sm text-[#D4D4D4]"
                  >
                    <span className="truncate">{account.email}</span>
                    <span className="shrink-0 text-xs font-medium text-primary">
                      {tRoles(account.user.role)}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-[#A3A3A3]">
              {tLogin("passwordHint")}{" "}
              <span className="font-medium text-[#D4D4D4]">{MOCK_PASSWORD}</span>
            </p>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-1.5 border-t border-white/[0.08] px-8 py-5 text-center md:px-10">
          <p className="text-xs font-normal text-[#A3A3A3]">Version {APP_VERSION}</p>
          <p className="text-xs font-normal text-[#A3A3A3]/80">
            © {SITE_CONFIG.copyrightYear} {SITE_CONFIG.name}. All rights reserved.
          </p>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

export { LoginForm };
