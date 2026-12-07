"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeftIcon, CopyIcon, KeyRoundIcon, Trash2Icon } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ConfirmationModal } from "@/components/shared/confirmation-modal";
import { Badge } from "@/components/ui/badge";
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
import { Spinner } from "@/components/ui/spinner";
import { useBridgeApiKeys } from "@/features/bridge/hooks/use-bridge-api-keys";
import type { BridgeApiKeyRecord } from "@/features/bridge/types/bridge.types";
import { fadeIn } from "@/lib/motion/presets";
import { ROUTES } from "@/lib/constants/routes";

interface CreatedKeyState {
  name: string;
  rawKey: string;
}

async function copyToClipboard(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall back to a temporary textarea below.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-1000px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, value.length);
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

function BridgeKeysSettingsPage() {
  const t = useTranslations("settings.bridgeKeys");
  const tActions = useTranslations("common.actions");
  const prefersReducedMotion = useReducedMotion();
  const { keys, isLoading, loadError, createMutation, revokeMutation } = useBridgeApiKeys();

  const [createdKey, setCreatedKey] = useState<CreatedKeyState | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<BridgeApiKeyRecord | null>(null);

  const handleCreate = () => {
    createMutation.mutate(undefined, {
      onSuccess: (result) =>
        setCreatedKey({ name: result.key.name || t("defaultName"), rawKey: result.rawKey }),
    });
  };

  const handleCopy = async () => {
    if (!createdKey) return;
    const copied = await copyToClipboard(createdKey.rawKey);
    if (copied) toast.success(t("copied"));
    else toast.error(t("copyFailed"));
  };

  const handleRevoke = () => {
    if (!revokeTarget) return;
    revokeMutation.mutate(revokeTarget.id, {
      onSuccess: () => setRevokeTarget(null),
    });
  };

  return (
    <motion.div
      className="mx-auto max-w-3xl space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div>
        <Link
          href={ROUTES.SETTINGS}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeftIcon className="size-4" />
          {t("back")}
        </Link>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <section className="rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">{t("createTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("createDescription")}</p>
          </div>
          <Button
            className="rounded-xl"
            onClick={handleCreate}
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? (
              <Spinner size="sm" className="text-primary-foreground" />
            ) : (
              <KeyRoundIcon className="size-4" />
            )}
            {t("create")}
          </Button>
        </div>
        <p className="mt-4 rounded-xl border border-border/70 bg-background/40 p-3 text-sm text-muted-foreground">
          {t("hint")}
        </p>
      </section>

      <section className="space-y-3 rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm">
        <h2 className="text-lg font-semibold text-foreground">{t("listTitle")}</h2>
        {loadError ? (
          <p className="text-sm text-destructive">{t("loadError")}</p>
        ) : null}
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner size="sm" />
            {t("loading")}
          </div>
        ) : null}
        {!isLoading && keys.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
        ) : null}

        {keys.map((key) => (
          <div
            key={key.id}
            className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background/40 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-foreground">
                  {key.name || t("defaultName")}
                </p>
                <Badge variant={key.status === "active" ? "success" : "secondary"}>
                  {t(`status.${key.status}`)}
                </Badge>
              </div>
              <p className="truncate font-mono text-xs text-muted-foreground">
                {key.keyPrefix}••••••••
              </p>
              <div className="flex flex-wrap gap-1.5">
                {key.scopes.map((scope) => (
                  <Badge key={scope} variant="outline" size="sm">
                    {scope}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {t("lastUsed", { value: key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleString() : t("never") })}
              </p>
            </div>
            {key.status === "active" ? (
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => setRevokeTarget(key)}
              >
                <Trash2Icon className="size-4" />
                {t("revoke")}
              </Button>
            ) : null}
          </div>
        ))}
      </section>

      <Dialog open={createdKey !== null} onOpenChange={(open) => { if (!open) setCreatedKey(null); }}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>{t("createdTitle")}</DialogTitle>
            <DialogDescription>{t("createdDescription")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="bridge-created-key">{t("keyLabel")}</Label>
            <div className="flex gap-2">
              <Input
                id="bridge-created-key"
                readOnly
                spellCheck={false}
                autoComplete="off"
                value={createdKey?.rawKey ?? ""}
                onClick={(event) => event.currentTarget.select()}
                onFocus={(event) => event.currentTarget.select()}
                className="font-mono text-xs"
              />
              <Button variant="outline" className="rounded-xl" onClick={() => void handleCopy()}>
                <CopyIcon className="size-4" />
                {t("copy")}
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button className="rounded-xl" onClick={() => setCreatedKey(null)}>
              {tActions("close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationModal
        open={revokeTarget !== null}
        onOpenChange={(open) => { if (!open) setRevokeTarget(null); }}
        title={t("revokeTitle")}
        description={t("revokeDescription")}
        confirmLabel={t("revoke")}
        variant="destructive"
        isLoading={revokeMutation.isPending}
        onConfirm={handleRevoke}
      />
    </motion.div>
  );
}

export { BridgeKeysSettingsPage };
