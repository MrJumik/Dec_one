"use client";

import { formatDistanceToNow } from "date-fns";
import { useTranslations } from "next-intl";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Application } from "@/features/applications/types/application.types";
import { cn } from "@/lib/utils";

interface ApplicationOwnerCellProps {
  application: Application;
}

function ApplicationOwnerCell({ application }: ApplicationOwnerCellProps) {
  const t = useTranslations("applications.ownership");

  if (!application.owner) {
    return <span className="text-sm text-muted-foreground">{t("none")}</span>;
  }

  return (
    <div className="flex items-center gap-3">
      <Avatar className="size-8 rounded-lg">
        <AvatarFallback
          className={cn(
            "rounded-lg text-xs font-semibold text-white",
            application.owner.avatarColor ?? "bg-primary/15 text-primary"
          )}
        >
          {application.owner.initials}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{application.owner.name}</p>
        {application.assignedAt ? (
          <p className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(application.assignedAt), { addSuffix: true })}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export { ApplicationOwnerCell };
