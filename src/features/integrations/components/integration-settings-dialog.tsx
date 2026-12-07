"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateIntegrationSettings, updateIntegrationSyncType } from "@/features/integrations/services/integration.service";
import type {
  IntegrationSettings,
  IntegrationSyncType,
  IntegrationViewModel,
} from "@/features/integrations/types/integration.types";

interface IntegrationSettingsDialogProps {
  integration: IntegrationViewModel;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function IntegrationSettingsDialog({
  integration,
  open,
  onOpenChange,
}: IntegrationSettingsDialogProps) {
  const t = useTranslations("integrations.settingsDialog");
  const tIntegrations = useTranslations("integrations");
  const tSync = useTranslations("integrations.syncType");
  const tActions = useTranslations("common.actions");
  const [draft, setDraft] = useState(integration.settings);
  const [syncType, setSyncType] = useState<IntegrationSyncType>(integration.syncType);

  useEffect(() => {
    if (open) {
      setDraft(integration.settings);
      setSyncType(integration.syncType);
    }
  }, [integration.settings, integration.syncType, open]);

  const patchSettings = (patch: Partial<IntegrationSettings>) => {
    setDraft((current) => ({ ...current, ...patch }));
  };

  const handleSave = () => {
    updateIntegrationSettings(integration.id, draft);
    updateIntegrationSyncType(integration.id, syncType);
    toast.success(t("saved"));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>{t("title", { name: tIntegrations(integration.nameKey) })}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>{t("syncType")}</Label>
            <Select
              value={syncType}
              onValueChange={(value) => {
                if (value) setSyncType(value as IntegrationSyncType);
              }}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="manual">{tSync("manual")}</SelectItem>
                <SelectItem value="automatic">{tSync("automatic")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border/60 px-3 py-2.5">
            <div>
              <p className="text-sm font-medium text-foreground">{t("syncEnabled")}</p>
              <p className="text-xs text-muted-foreground">{t("syncEnabledHint")}</p>
            </div>
            <Switch
              checked={draft.syncEnabled}
              onCheckedChange={(checked) => patchSettings({ syncEnabled: checked })}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border/60 px-3 py-2.5">
            <div>
              <p className="text-sm font-medium text-foreground">{t("notifyOnFailure")}</p>
              <p className="text-xs text-muted-foreground">{t("notifyOnFailureHint")}</p>
            </div>
            <Switch
              checked={draft.notifyOnFailure}
              onCheckedChange={(checked) => patchSettings({ notifyOnFailure: checked })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="integration-account">{t("accountLabel")}</Label>
            <Input
              id="integration-account"
              value={draft.accountLabel}
              onChange={(event) => patchSettings({ accountLabel: event.target.value })}
              className="rounded-xl"
              placeholder={t("accountPlaceholder")}
            />
          </div>

          {(integration.id === "google-sheets") && (
            <div className="space-y-2">
              <Label htmlFor="spreadsheet-id">{t("spreadsheetId")}</Label>
              <Input
                id="spreadsheet-id"
                value={draft.spreadsheetId}
                onChange={(event) => patchSettings({ spreadsheetId: event.target.value })}
                className="rounded-xl"
              />
            </div>
          )}

          {integration.id === "google-drive" && (
            <div className="space-y-2">
              <Label htmlFor="folder-id">{t("folderId")}</Label>
              <Input
                id="folder-id"
                value={draft.folderId}
                onChange={(event) => patchSettings({ folderId: event.target.value })}
                className="rounded-xl"
              />
            </div>
          )}

          {integration.id === "jira" && (
            <>
              <div className="space-y-2">
                <Label htmlFor="project-key">{t("projectKey")}</Label>
                <Input
                  id="project-key"
                  value={draft.projectKey}
                  onChange={(event) => patchSettings({ projectKey: event.target.value })}
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="webhook-url">{t("webhookUrl")}</Label>
                <Input
                  id="webhook-url"
                  value={draft.webhookUrl}
                  onChange={(event) => patchSettings({ webhookUrl: event.target.value })}
                  className="rounded-xl"
                />
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" className="rounded-xl" onClick={() => onOpenChange(false)}>
            {tActions("cancel")}
          </Button>
          <Button className="rounded-xl" onClick={handleSave}>
            {tActions("saveShort")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { IntegrationSettingsDialog };
