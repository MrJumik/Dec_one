"use client";

import { format, parseISO } from "date-fns";
import { CheckCircle2Icon, XCircleIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import {
  DataTable,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  Table,
  TableBody,
  DataTableRow,
} from "@/components/shared/data-table";
import { getUserActivity } from "@/features/users/constants/mock-user-activity";
import type { ManagedUser } from "@/features/users/types/user.types";
import { cn } from "@/lib/utils";

interface UserActivityTabProps {
  user: ManagedUser;
}

function UserActivityTab({ user }: UserActivityTabProps) {
  const t = useTranslations("users.activity");
  const activity = getUserActivity(user.id);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border/80 bg-card/60 backdrop-blur-sm">
        <div className="border-b border-border/80 px-6 py-5">
          <h3 className="text-lg font-semibold text-foreground">{t("loginHistory.title")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("loginHistory.description")}</p>
        </div>

        <DataTable className="overflow-hidden rounded-none border-0">
          <div className="overflow-x-auto">
            <Table className="min-w-[760px]">
              <DataTableHeader>
                <tr className="border-b border-border">
                  <DataTableHead>{t("columns.dateTime")}</DataTableHead>
                  <DataTableHead>{t("columns.device")}</DataTableHead>
                  <DataTableHead>{t("columns.location")}</DataTableHead>
                  <DataTableHead>{t("columns.ipAddress")}</DataTableHead>
                  <DataTableHead>{t("columns.status")}</DataTableHead>
                </tr>
              </DataTableHeader>
              <TableBody>
                {activity.loginHistory.map((entry) => (
                  <DataTableRow key={entry.id} className="border-border/60">
                    <DataTableCell className="text-foreground">
                      {format(parseISO(entry.timestamp), "MMM d, yyyy · h:mm a")}
                    </DataTableCell>
                    <DataTableCell className="text-muted-foreground">{entry.device}</DataTableCell>
                    <DataTableCell className="text-muted-foreground">{entry.location}</DataTableCell>
                    <DataTableCell className="font-mono text-xs text-muted-foreground">
                      {entry.ipAddress}
                    </DataTableCell>
                    <DataTableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          "gap-1 rounded-md text-[11px] font-medium",
                          entry.success
                            ? "border-success/30 bg-success/10 text-success"
                            : "border-destructive/30 bg-destructive/10 text-destructive"
                        )}
                      >
                        {entry.success ? (
                          <CheckCircle2Icon className="size-3" aria-hidden />
                        ) : (
                          <XCircleIcon className="size-3" aria-hidden />
                        )}
                        {entry.success ? t("status.success") : t("status.failed")}
                      </Badge>
                    </DataTableCell>
                  </DataTableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DataTable>
      </section>

      <section className="rounded-2xl border border-border/80 bg-card/60 backdrop-blur-sm">
        <div className="border-b border-border/80 px-6 py-5">
          <h3 className="text-lg font-semibold text-foreground">{t("recentActions.title")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("recentActions.description")}</p>
        </div>

        <ul className="divide-y divide-border/80">
          {activity.recentActions.map((entry, index) => (
            <li key={entry.id} className="flex gap-4 px-6 py-4">
              <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {activity.recentActions.length - index}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-medium text-foreground">{entry.title}</p>
                  <time
                    dateTime={entry.timestamp}
                    className="text-xs text-muted-foreground"
                  >
                    {format(parseISO(entry.timestamp), "MMM d, yyyy · h:mm a")}
                  </time>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{entry.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export { UserActivityTab };
