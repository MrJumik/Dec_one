"use client";

import { useCallback, useId, useState } from "react";
import { UserRoundSearchIcon } from "lucide-react";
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
import { useRole } from "@/features/auth/context/role-context";
import { isImpersonationTargetRoleAllowed } from "@/features/auth/utils/impersonation-target";
import type { ManagedUser } from "@/features/users/types/user.types";
import { cn } from "@/lib/utils";

type ImpersonationTarget = Pick<ManagedUser, "id" | "fullName" | "role" | "status">;

interface ImpersonationController {
  canImpersonate: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  reason: string;
  setReason: (reason: string) => void;
  isStarting: boolean;
  start: () => Promise<void>;
}

function useImpersonationController(user: ImpersonationTarget): ImpersonationController {
  const t = useTranslations("impersonation.action");
  const { isSuperAdmin } = useRole();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isStarting, setIsStarting] = useState(false);

  const canImpersonate =
    isSuperAdmin && user.status === "active" && isImpersonationTargetRoleAllowed(user.role);

  const start = useCallback(async () => {
    const popup = window.open("about:blank", "_blank");
    if (!popup) {
      toast.error(t("popupBlocked"));
      return;
    }

    setIsStarting(true);
    try {
      const response = await fetch("/api/impersonation/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, reason }),
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Impersonation start failed");
      }

      const data = (await response.json()) as { exchangeUrl: string };
      popup.opener = null;
      popup.location.assign(data.exchangeUrl);
      setOpen(false);
      setReason("");
      toast.success(t("success"));
    } catch {
      popup.close();
      toast.error(t("error"));
    } finally {
      setIsStarting(false);
    }
  }, [reason, t, user.id]);

  return { canImpersonate, open, setOpen, reason, setReason, isStarting, start };
}

interface ImpersonationDialogProps {
  controller: ImpersonationController;
}

function ImpersonationDialog({ controller }: ImpersonationDialogProps) {
  const t = useTranslations("impersonation.action");
  const tCommon = useTranslations("common.actions");
  const reasonId = useId();

  return (
    <Dialog open={controller.open} onOpenChange={controller.setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor={reasonId}>{t("reasonLabel")}</Label>
          <Input
            id={reasonId}
            value={controller.reason}
            maxLength={500}
            onChange={(event) => controller.setReason(event.target.value)}
            placeholder={t("reasonPlaceholder")}
          />
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={controller.isStarting}
            onClick={() => controller.setOpen(false)}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            type="button"
            disabled={controller.isStarting}
            onClick={() => void controller.start()}
          >
            {controller.isStarting ? t("starting") : t("start")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ImpersonateUserButtonProps {
  user: ImpersonationTarget;
  className?: string;
}

function ImpersonateUserButton({ user, className }: ImpersonateUserButtonProps) {
  const t = useTranslations("impersonation.action");
  const controller = useImpersonationController(user);

  if (!controller.canImpersonate) {
    return null;
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={cn("rounded-xl", className)}
        onClick={() => controller.setOpen(true)}
      >
        <UserRoundSearchIcon className="size-4" aria-hidden />
        {t("menu")}
      </Button>
      <ImpersonationDialog controller={controller} />
    </>
  );
}

export { ImpersonateUserButton, ImpersonationDialog, useImpersonationController };
export type { ImpersonationController };
