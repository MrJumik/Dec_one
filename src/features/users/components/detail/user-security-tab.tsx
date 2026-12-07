"use client";

import { useState } from "react";
import { KeyRoundIcon, LogOutIcon, UserXIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ConfirmationModal } from "@/components/shared/confirmation-modal";
import { Button } from "@/components/ui/button";
import { isProtectedRole } from "@/features/auth/types/auth.types";
import { useUsersStore } from "@/features/users/stores/users.store";
import type { ManagedUser } from "@/features/users/types/user.types";

type SecurityAction = "reset-password" | "deactivate" | "force-logout";

interface UserSecurityTabProps {
  user: ManagedUser;
}

function UserSecurityTab({ user }: UserSecurityTabProps) {
  const t = useTranslations("users.detail.security");
  const tDialogs = useTranslations("users.dialogs");
  const tToast = useTranslations("users.toast");

  const deactivateUser = useUsersStore((state) => state.deactivateUser);
  const protectedUser = isProtectedRole(user.role);
  const [pendingAction, setPendingAction] = useState<SecurityAction | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleConfirm = async () => {
    if (!pendingAction || protectedUser) {
      return;
    }

    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 350));

    switch (pendingAction) {
      case "reset-password":
        toast.success(tToast("passwordResetSent", { email: user.email }));
        break;
      case "deactivate":
        deactivateUser(user.id);
        toast.success(tToast("deactivated", { name: user.fullName }));
        break;
      case "force-logout":
        toast.success(tToast("forceLogout", { name: user.fullName }));
        break;
    }

    setIsLoading(false);
    setPendingAction(null);
  };

  const actions = [
    {
      id: "reset-password" as const,
      title: t("resetPassword.title"),
      description: t("resetPassword.description"),
      icon: KeyRoundIcon,
      label: t("resetPassword.label"),
      variant: "outline" as const,
      disabled: protectedUser,
    },
    {
      id: "deactivate" as const,
      title: t("deactivate.title"),
      description: t("deactivate.description"),
      icon: UserXIcon,
      label: t("deactivate.label"),
      variant: "destructive" as const,
      disabled: user.status === "inactive" || protectedUser,
    },
    {
      id: "force-logout" as const,
      title: t("forceLogout.title"),
      description: t("forceLogout.description"),
      icon: LogOutIcon,
      label: t("forceLogout.label"),
      variant: "outline" as const,
      disabled: user.status === "inactive" || protectedUser,
    },
  ];

  return (
    <>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <div
              key={action.id}
              className="flex flex-col rounded-2xl border border-border/80 bg-card/60 p-5 backdrop-blur-sm"
            >
              <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-muted/60">
                <Icon className="size-5 text-foreground" aria-hidden />
              </div>
              <h3 className="text-base font-semibold text-foreground">{action.title}</h3>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">{action.description}</p>
              <Button
                variant={action.variant}
                size="sm"
                className="mt-5 rounded-xl"
                disabled={action.disabled}
                onClick={() => setPendingAction(action.id)}
              >
                {action.label}
              </Button>
            </div>
          );
        })}
      </div>

      <ConfirmationModal
        open={pendingAction === "reset-password"}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title={tDialogs("resetPassword.title")}
        description={tDialogs("resetPassword.descriptionShort", { email: user.email })}
        confirmLabel={tDialogs("resetPassword.confirm")}
        isLoading={isLoading}
        onConfirm={() => void handleConfirm()}
      />

      <ConfirmationModal
        open={pendingAction === "deactivate"}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title={tDialogs("deactivate.title")}
        description={tDialogs("deactivate.descriptionImmediate", { name: user.fullName })}
        confirmLabel={tDialogs("deactivate.confirm")}
        variant="destructive"
        isLoading={isLoading}
        onConfirm={() => void handleConfirm()}
      />

      <ConfirmationModal
        open={pendingAction === "force-logout"}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title={tDialogs("forceLogout.title")}
        description={tDialogs("forceLogout.description", { name: user.fullName })}
        confirmLabel={tDialogs("forceLogout.confirm")}
        isLoading={isLoading}
        onConfirm={() => void handleConfirm()}
      />
    </>
  );
}

export { UserSecurityTab };
