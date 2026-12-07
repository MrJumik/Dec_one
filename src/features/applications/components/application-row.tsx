"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { ArrowUpRightIcon, BriefcaseIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ApplicationOwnerCell } from "@/features/applications/components/application-owner-cell";
import { useTakeApplicationIntoWork } from "@/features/applications/hooks/use-take-application-into-work";
import type { Application } from "@/features/applications/types/application.types";
import { ROUTES } from "@/lib/constants/routes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DataTableCell,
  DataTableRow,
} from "@/components/shared/data-table";
import { cn } from "@/lib/utils";

interface ApplicationRowProps {
  application: Application;
}

const STATUS_STYLES = {
  new: "border-info/30 bg-info/10 text-info",
  assigned: "border-primary/30 bg-primary/10 text-primary",
  under_review: "border-warning/30 bg-warning/10 text-warning",
  approved: "border-success/30 bg-success/10 text-success",
  rejected: "border-destructive/30 bg-destructive/10 text-destructive",
  needs_info: "border-primary/30 bg-primary/10 text-primary",
  archived: "border-muted-foreground/30 bg-muted/40 text-muted-foreground",
  duplicate: "border-warning/30 bg-warning/10 text-warning",
} as const;

function ApplicationRow({ application: initialApplication }: ApplicationRowProps) {
  const t = useTranslations("applications");
  const {
    application: liveApplication,
    takeIntoWork,
    canTake,
    isPending,
  } = useTakeApplicationIntoWork(initialApplication.id);

  const application = liveApplication ?? initialApplication;

  const handleTakeIntoWork = async () => {
    const success = await takeIntoWork();
    if (success) {
      toast.success(t("ownership.takeSuccess"));
      return;
    }

    toast.error(t("ownership.takeFailed"));
  };

  return (
    <DataTableRow className="border-border/60 hover:bg-muted/30">
      <DataTableCell>
        <span className="font-medium text-foreground">{application.candidateName}</span>
        <p className="mt-1 text-xs text-muted-foreground">{application.candidateEmail}</p>
      </DataTableCell>
      <DataTableCell>
        <span className="block max-w-[180px] truncate text-sm text-foreground">
          {application.positionTitle}
        </span>
      </DataTableCell>
      <DataTableCell>
        <Badge variant="outline" className={cn("rounded-lg", STATUS_STYLES[application.status])}>
          {t(`status.${application.status}`)}
        </Badge>
      </DataTableCell>
      <DataTableCell>
        <ApplicationOwnerCell application={application} />
      </DataTableCell>
      <DataTableCell className="text-sm text-muted-foreground">
        {formatDistanceToNow(new Date(application.submittedAt), { addSuffix: true })}
      </DataTableCell>
      <DataTableCell className="text-right">
        <div className="flex flex-wrap items-center justify-end gap-2">
          {!application.owner ? (
            <Button
              size="sm"
              className="rounded-xl"
              disabled={!canTake || isPending}
              onClick={() => void handleTakeIntoWork()}
            >
              <BriefcaseIcon className="size-4" aria-hidden />
              {t("ownership.takeIntoWork")}
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            className="rounded-xl"
            render={
              <Link href={ROUTES.APPLICATION(application.id)}>
                {t("openApplication")}
                <ArrowUpRightIcon className="size-4" aria-hidden />
              </Link>
            }
          />
        </div>
      </DataTableCell>
    </DataTableRow>
  );
}

export { ApplicationRow };
