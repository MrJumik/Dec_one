"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { LanguageSelector } from "@/components/shared/language-selector";
import { Button } from "@/components/ui/button";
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
import { useAuth } from "@/features/auth/context/authentication-context";
import { usePermissions } from "@/features/auth/context/permission-context";
import { useRole } from "@/features/auth/context/role-context";
import {
  getDashboardLayoutKey,
  useDashboardLayoutStore,
} from "@/features/dashboard/stores/dashboard-layout.store";
import { getDefaultDashboardLayout } from "@/features/dashboard/utils/dashboard-layout";
import { PipelineStagesSettings } from "@/features/pipeline";
import { useProfileStore } from "@/features/profile/stores/profile.store";
import type {
  DashboardWidgetId,
  ProfileDateFormat,
  ProfileThemePreference,
} from "@/features/profile/types/profile.types";
import { getDashboardWidgetOptionsForRole } from "@/features/settings/constants/dashboard-widgets";
import {
  APPEARANCE_OPTIONS,
  DATE_FORMAT_OPTIONS,
  TIMEZONE_OPTIONS,
} from "@/features/settings/constants/settings-options";
import { isPresentationMode } from "@/lib/demo/config";
import { resetPresentationDemoData } from "@/lib/demo/reset-presentation-data";
import { useThemePreference } from "@/hooks/use-theme-preference";
import { fadeIn } from "@/lib/motion/presets";
import { ROUTES } from "@/lib/constants/routes";

function SettingsPage() {
  const t = useTranslations("settings");
  const tDashboard = useTranslations("dashboard.sections");
  const tCommon = useTranslations("common");
  const tEnums = useTranslations("enums");
  const prefersReducedMotion = useReducedMotion();
  const { user } = useAuth();
  const { role, isAdmin } = useRole();
  const { hasPermission } = usePermissions();
  const canManageIntegrations = hasPermission("manage_integrations");
  const canUseBridge = hasPermission("use_bridge") || canManageIntegrations;
  const canViewCalendar = hasPermission("view_calendar");
  const canManagePipelineStages = hasPermission("manage_pipeline_stages");
  const canManageSystemSettings = hasPermission("manage_system_settings");
  const getProfile = useProfileStore((state) => state.getProfile);
  const updateProfile = useProfileStore((state) => state.updateProfile);
  const setDashboardLayout = useDashboardLayoutStore((state) => state.setLayout);
  const storedProfile = useProfileStore((state) =>
    user ? state.profiles[user.id] : undefined
  );
  const dashboardLayouts = useDashboardLayoutStore((state) => state.layouts);
  const { preference, setPreference } = useThemePreference();
  const presentationMode = isPresentationMode();

  const [isSaving, setIsSaving] = useState(false);
  const [draft, setDraft] = useState(() => (user ? getProfile(user.id) : null));

  useEffect(() => {
    if (!user) {
      return;
    }

    setDraft(getProfile(user.id));
  }, [getProfile, storedProfile, user]);

  const roleLayout = useMemo(() => {
    if (!user || !role) {
      return null;
    }

    return (
      dashboardLayouts[getDashboardLayoutKey(user.id, role)] ?? getDefaultDashboardLayout(role)
    );
  }, [dashboardLayouts, role, user]);

  const widgetEntries = useMemo(() => {
    if (!role || !roleLayout) {
      return [];
    }

    return getDashboardWidgetOptionsForRole(role).map((widget) => ({
      ...widget,
      enabled: roleLayout.visibility[widget.id] ?? true,
    }));
  }, [role, roleLayout]);

  if (!user || !draft || !role || !roleLayout) {
    return null;
  }

  const resetDraft = () => {
    setDraft(getProfile(user.id));
  };

  const handleSave = async () => {
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 350));

    updateProfile(user.id, {
      preferences: draft.preferences,
      notifications: draft.notifications,
    });

    setPreference(draft.preferences.theme);
    setIsSaving(false);
    toast.success(t("toast.saved"));
  };

  return (
    <motion.div
      className="mx-auto max-w-3xl space-y-8"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      {canManageIntegrations ? (
        <SettingsSection
          title={t("sections.integrations.title")}
          description={t("sections.integrations.description")}
        >
          <Link
            href={ROUTES.INTEGRATIONS}
            className="flex items-center justify-between rounded-xl border border-border/70 bg-background/40 px-4 py-4 transition-colors hover:border-border hover:bg-background/60"
          >
            <div>
              <p className="text-sm font-medium text-foreground">{t("sections.integrations.linkTitle")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("sections.integrations.linkDescription")}</p>
            </div>
            <ChevronRightIcon className="size-5 text-muted-foreground" />
          </Link>
        </SettingsSection>
      ) : null}

      {canViewCalendar ? (
        <SettingsSection
          title={t("sections.calendarConnections.title")}
          description={t("sections.calendarConnections.description")}
        >
          <Link
            href={ROUTES.SETTINGS_CALENDAR}
            className="flex items-center justify-between rounded-xl border border-border/70 bg-background/40 px-4 py-4 transition-colors hover:border-border hover:bg-background/60"
          >
            <div>
              <p className="text-sm font-medium text-foreground">
                {t("sections.calendarConnections.linkTitle")}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("sections.calendarConnections.linkDescription")}
              </p>
            </div>
            <ChevronRightIcon className="size-5 text-muted-foreground" />
          </Link>
        </SettingsSection>
      ) : null}

      {canUseBridge ? (
        <SettingsSection
          title={t("sections.bridgeKeys.title")}
          description={t("sections.bridgeKeys.description")}
        >
          <Link
            href={ROUTES.SETTINGS_BRIDGE_KEYS}
            className="flex items-center justify-between rounded-xl border border-border/70 bg-background/40 px-4 py-4 transition-colors hover:border-border hover:bg-background/60"
          >
            <div>
              <p className="text-sm font-medium text-foreground">{t("sections.bridgeKeys.linkTitle")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("sections.bridgeKeys.linkDescription")}</p>
            </div>
            <ChevronRightIcon className="size-5 text-muted-foreground" />
          </Link>
        </SettingsSection>
      ) : null}

      {isAdmin ? (
        <SettingsSection
          title={t("sections.candidateFields.title")}
          description={t("sections.candidateFields.description")}
        >
          <Link
            href={ROUTES.SETTINGS_CANDIDATE_FIELDS}
            className="flex items-center justify-between rounded-xl border border-border/70 bg-background/40 px-4 py-4 transition-colors hover:border-border hover:bg-background/60"
          >
            <div>
              <p className="text-sm font-medium text-foreground">{t("sections.candidateFields.linkTitle")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("sections.candidateFields.linkDescription")}</p>
            </div>
            <ChevronRightIcon className="size-5 text-muted-foreground" />
          </Link>
        </SettingsSection>
      ) : null}

      {canManagePipelineStages ? (
        <SettingsSection
          title={t("sections.pipelineStages.title")}
          description={t("sections.pipelineStages.description")}
        >
          <PipelineStagesSettings />
        </SettingsSection>
      ) : null}

      {(isAdmin || canManageSystemSettings) && presentationMode ? (
        <SettingsSection
          title={t("sections.presentationDemo.title")}
          description={t("sections.presentationDemo.description")}
        >
          <div className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">
                {t("sections.presentationDemo.resetTitle")}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("sections.presentationDemo.resetDescription")}
              </p>
            </div>
            <Button
              variant="destructive"
              className="rounded-xl"
              onClick={() => resetPresentationDemoData()}
            >
              {t("sections.presentationDemo.resetAction")}
            </Button>
          </div>
        </SettingsSection>
      ) : null}

      <SettingsSection
        title={t("sections.appearance.title")}
        description={t("sections.appearance.description")}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {APPEARANCE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                const next = option.value as ProfileThemePreference | "system";
                setDraft({
                  ...draft,
                  preferences: {
                    ...draft.preferences,
                    theme: next === "system" ? "dark" : next,
                  },
                });
                setPreference(next);
              }}
              className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                preference === option.value
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border/80 bg-card/60 text-muted-foreground hover:border-border hover:text-foreground"
              }`}
            >
              <span className="text-sm font-medium">{tEnums(`theme.${option.value}`)}</span>
            </button>
          ))}
        </div>
      </SettingsSection>

      <SettingsSection
        title={t("sections.language.title")}
        description={t("sections.language.description")}
      >
        <LanguageSelector />
      </SettingsSection>

      <SettingsSection
        title={t("sections.timezone.title")}
        description={t("sections.timezone.description")}
      >
        <SelectField
          label={tCommon("labels.timezone")}
          value={draft.preferences.timezone}
          options={TIMEZONE_OPTIONS.map((option) => ({
            value: option.value,
            label: tEnums(`timezone.${option.value}`),
          }))}
          onValueChange={(value) =>
            setDraft({
              ...draft,
              preferences: { ...draft.preferences, timezone: value },
            })
          }
        />
      </SettingsSection>

      <SettingsSection
        title={t("sections.dateFormat.title")}
        description={t("sections.dateFormat.description")}
      >
        <SelectField
          label={t("sections.dateFormat.title")}
          value={draft.preferences.dateFormat}
          options={DATE_FORMAT_OPTIONS.map((option) => ({
            value: option.value,
            label: tEnums(`dateFormat.${option.value}`),
          }))}
          onValueChange={(value) =>
            setDraft({
              ...draft,
              preferences: {
                ...draft.preferences,
                dateFormat: value as ProfileDateFormat,
              },
            })
          }
        />
      </SettingsSection>

      <SettingsSection
        title={t("sections.notifications.title")}
        description={t("sections.notifications.description")}
      >
        <div className="space-y-3">
          <ToggleRow
            label={t("notifications.taskReminders.label")}
            description={t("notifications.taskReminders.description")}
            checked={draft.notifications.taskReminders}
            onCheckedChange={(checked) =>
              setDraft({
                ...draft,
                notifications: { ...draft.notifications, taskReminders: checked },
              })
            }
          />
          <ToggleRow
            label={t("notifications.email.label")}
            description={t("notifications.email.description")}
            checked={draft.notifications.emailNotifications}
            onCheckedChange={(checked) =>
              setDraft({
                ...draft,
                notifications: { ...draft.notifications, emailNotifications: checked },
              })
            }
          />
          <ToggleRow
            label={t("notifications.browser.label")}
            description={t("notifications.browser.description")}
            checked={draft.notifications.browserNotifications}
            onCheckedChange={(checked) =>
              setDraft({
                ...draft,
                notifications: { ...draft.notifications, browserNotifications: checked },
              })
            }
          />
          <ToggleRow
            label={t("notifications.candidateUpdates.label")}
            description={t("notifications.candidateUpdates.description")}
            checked={draft.notifications.candidateUpdates}
            onCheckedChange={(checked) =>
              setDraft({
                ...draft,
                notifications: { ...draft.notifications, candidateUpdates: checked },
              })
            }
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t("sections.dashboard.title")}
        description={t("sections.dashboard.description")}
      >
        <div className="space-y-3">
          {widgetEntries.map((widget) => (
            <ToggleRow
              key={widget.id}
              label={tDashboard(`${widget.messageKey}.title`)}
              description={tDashboard(`${widget.messageKey}.description`, { count: 0 })}
              checked={widget.enabled}
              onCheckedChange={(checked) => {
                if (!user || !role) {
                  return;
                }

                setDashboardLayout(user.id, role, {
                  ...roleLayout,
                  visibility: {
                    ...roleLayout.visibility,
                    [widget.id as DashboardWidgetId]: checked,
                  },
                });
              }}
            />
          ))}
        </div>
      </SettingsSection>

      <div className="flex justify-end gap-2 border-t border-border/80 pt-4">
        <Button variant="outline" className="rounded-xl" onClick={resetDraft} disabled={isSaving}>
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

function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

function SelectField({
  label,
  value,
  options,
  onValueChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onValueChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2 md:max-w-md">
      <Label>{label}</Label>
      <Select value={value} onValueChange={(next) => onValueChange(next ?? value)}>
        <SelectTrigger className="rounded-xl">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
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

export { SettingsPage };
