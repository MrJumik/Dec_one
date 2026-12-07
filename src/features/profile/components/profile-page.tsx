"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CameraIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { LanguageSelector } from "@/components/shared/language-selector";
import { PasswordInput } from "@/components/shared/password-input";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/features/auth/context/authentication-context";
import { useRoleLabel } from "@/i18n/hooks/use-role-label";
import { useCurrentProfile } from "@/features/profile/hooks/use-current-profile";
import { useProfileStore } from "@/features/profile/stores/profile.store";
import type {
  ProfileNotifications,
  ProfilePreferences,
} from "@/features/profile/types/profile.types";
import { APPEARANCE_OPTIONS, TIMEZONE_OPTIONS } from "@/features/settings/constants/settings-options";
import { DEPARTMENT_OPTIONS } from "@/features/users/constants/mock-users";
import { useUsersStore } from "@/features/users/stores/users.store";
import { useThemePreference } from "@/hooks/use-theme-preference";
import { fadeIn } from "@/lib/motion/presets";

interface ProfileFormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  avatarUrl: string | null;
  preferences: ProfilePreferences;
  notifications: ProfileNotifications;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

function ProfilePage() {
  const t = useTranslations("profile");
  const tCommon = useTranslations("common");
  const tEnums = useTranslations("enums");
  const prefersReducedMotion = useReducedMotion();
  const { user } = useAuth();
  const roleLabel = useRoleLabel(user?.role ?? null);
  const profileView = useCurrentProfile();
  const updateUser = useUsersStore((state) => state.updateUser);
  const updateProfile = useProfileStore((state) => state.updateProfile);
  const { setPreference } = useThemePreference();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<ProfileFormState | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!profileView) {
      return;
    }

    setForm({
      firstName: profileView.firstName,
      lastName: profileView.lastName,
      email: profileView.email,
      phone: profileView.phone,
      department: profileView.department,
      avatarUrl: profileView.avatarUrl,
      preferences: { ...profileView.preferences },
      notifications: { ...profileView.notifications },
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
  }, [profileView]);

  if (!user || !profileView || !form) {
    return null;
  }

  const resetForm = () => {
    setForm({
      firstName: profileView.firstName,
      lastName: profileView.lastName,
      email: profileView.email,
      phone: profileView.phone,
      department: profileView.department,
      avatarUrl: profileView.avatarUrl,
      preferences: { ...profileView.preferences },
      notifications: { ...profileView.notifications },
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : null;
      setForm((current) => (current ? { ...current, avatarUrl: result } : current));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim()) {
      toast.error(t("toast.requiredFields"));
      return;
    }

    if (form.newPassword || form.confirmPassword || form.currentPassword) {
      if (!form.currentPassword) {
        toast.error(t("toast.currentPasswordRequired"));
        return;
      }

      if (form.newPassword.length < 8) {
        toast.error(t("toast.passwordMinLength"));
        return;
      }

      if (form.newPassword !== form.confirmPassword) {
        toast.error(t("toast.passwordMismatch"));
        return;
      }
    }

    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 400));

    const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();

    updateUser(user.id, {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      fullName,
      email: form.email.trim(),
      phone: form.phone.trim(),
      department: form.department,
    });

    updateProfile(user.id, {
      avatarUrl: form.avatarUrl,
      preferences: form.preferences,
      notifications: form.notifications,
    });

    setPreference(form.preferences.theme);

    setIsSaving(false);
    setForm((current) =>
      current
        ? {
            ...current,
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
          }
        : current
    );

    toast.success(t("toast.updated"));
  };

  const previewUser = {
    ...user,
    fullName: `${form.firstName.trim()} ${form.lastName.trim()}`.trim() || user.fullName,
    initials: `${form.firstName.trim()[0] ?? ""}${form.lastName.trim()[0] ?? ""}`.toUpperCase() || user.initials,
    avatarUrl: form.avatarUrl ?? undefined,
  };

  return (
    <motion.div
      className="mx-auto max-w-4xl space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Tabs defaultValue="general" className="gap-6">
        <TabsList className="h-10 w-full justify-start overflow-x-auto bg-muted/60 p-1 sm:w-auto">
          <TabsTrigger value="general" className="rounded-md px-4">
            {t("tabs.general")}
          </TabsTrigger>
          <TabsTrigger value="security" className="rounded-md px-4">
            {t("tabs.security")}
          </TabsTrigger>
          <TabsTrigger value="preferences" className="rounded-md px-4">
            {t("tabs.preferences")}
          </TabsTrigger>
          <TabsTrigger value="notifications" className="rounded-md px-4">
            {t("tabs.notifications")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <SectionCard title={t("general.title")} description={t("general.description")}>
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="relative">
                <UserAvatar user={previewUser} size="lg" className="size-20" />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:text-foreground"
                  aria-label={tCommon("aria.uploadAvatar")}
                >
                  <CameraIcon className="size-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </div>
              <p className="text-sm text-muted-foreground">{t("general.avatarHint")}</p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field
                label={t("fields.firstName")}
                value={form.firstName}
                onChange={(value) => setForm({ ...form, firstName: value })}
              />
              <Field
                label={t("fields.lastName")}
                value={form.lastName}
                onChange={(value) => setForm({ ...form, lastName: value })}
              />
              <Field
                label={tCommon("labels.phone")}
                value={form.phone}
                onChange={(value) => setForm({ ...form, phone: value })}
                type="tel"
              />
              <Field
                label={tCommon("labels.email")}
                value={form.email}
                onChange={(value) => setForm({ ...form, email: value })}
                type="email"
              />
              <div className="space-y-2">
                <Label>{t("fields.department")}</Label>
                <Select
                  value={form.department}
                  onValueChange={(value) => setForm({ ...form, department: value ?? "" })}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder={t("fields.selectDepartment")} />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENT_OPTIONS.map((department) => (
                      <SelectItem key={department} value={department}>
                        {department}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t("fields.role")}</Label>
                <Input value={roleLabel ?? ""} readOnly disabled className="rounded-xl" />
              </div>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="security">
          <SectionCard title={t("security.title")} description={t("security.description")}>
            <div className="grid grid-cols-1 gap-5 md:max-w-xl">
              <div className="space-y-2">
                <Label htmlFor="current-password">{t("security.currentPassword")}</Label>
                <PasswordInput
                  id="current-password"
                  value={form.currentPassword}
                  onChange={(event) => setForm({ ...form, currentPassword: event.target.value })}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-password">{t("security.newPassword")}</Label>
                <PasswordInput
                  id="new-password"
                  value={form.newPassword}
                  onChange={(event) => setForm({ ...form, newPassword: event.target.value })}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">{t("security.confirmPassword")}</Label>
                <PasswordInput
                  id="confirm-password"
                  value={form.confirmPassword}
                  onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
                  className="rounded-xl"
                />
              </div>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="preferences">
          <SectionCard title={t("preferences.title")} description={t("preferences.description")}>
            <div className="grid grid-cols-1 gap-5 md:max-w-xl">
              <div className="space-y-2">
                <Label>{tCommon("labels.language")}</Label>
                <LanguageSelector />
              </div>
              <div className="space-y-2">
                <Label>{tCommon("labels.theme")}</Label>
                <Select
                  value={form.preferences.theme}
                  onValueChange={(value) =>
                    setForm({
                      ...form,
                      preferences: {
                        ...form.preferences,
                        theme:
                          value === "light" || value === "system" || value === "dark"
                            ? value
                            : "dark",
                      },
                    })
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {APPEARANCE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {tEnums(`theme.${option.value}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{tCommon("labels.timezone")}</Label>
                <Select
                  value={form.preferences.timezone}
                  onValueChange={(value) =>
                    setForm({
                      ...form,
                      preferences: { ...form.preferences, timezone: value ?? form.preferences.timezone },
                    })
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {tEnums(`timezone.${option.value}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="notifications">
          <SectionCard title={t("notifications.title")} description={t("notifications.description")}>
            <div className="space-y-4">
              <ToggleRow
                label={t("notifications.email.label")}
                description={t("notifications.email.description")}
                checked={form.notifications.emailNotifications}
                onCheckedChange={(checked) =>
                  setForm({
                    ...form,
                    notifications: { ...form.notifications, emailNotifications: checked },
                  })
                }
              />
              <ToggleRow
                label={t("notifications.browser.label")}
                description={t("notifications.browser.description")}
                checked={form.notifications.browserNotifications}
                onCheckedChange={(checked) =>
                  setForm({
                    ...form,
                    notifications: { ...form.notifications, browserNotifications: checked },
                  })
                }
              />
              <ToggleRow
                label={t("notifications.taskReminders.label")}
                description={t("notifications.taskReminders.description")}
                checked={form.notifications.taskReminders}
                onCheckedChange={(checked) =>
                  setForm({
                    ...form,
                    notifications: { ...form.notifications, taskReminders: checked },
                  })
                }
              />
            </div>
          </SectionCard>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-2 border-t border-border/80 pt-4">
        <Button variant="outline" className="rounded-xl" onClick={resetForm} disabled={isSaving}>
          {tCommon("actions.cancel")}
        </Button>
        <Button className="rounded-xl" onClick={() => void handleSave()} disabled={isSaving}>
          {isSaving ? (
            <Spinner size="sm" className="text-primary-foreground" />
          ) : (
            tCommon("actions.save")
          )}
        </Button>
      </div>
    </motion.div>
  );
}

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="space-y-6">{children}</div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-xl"
      />
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-border/70 bg-background/40 p-4">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

export { ProfilePage };
