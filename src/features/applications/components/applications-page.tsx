"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { FileTextIcon, Loader2Icon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ApplicationFilters } from "@/features/applications/components/application-filters";
import { ApplicationRow } from "@/features/applications/components/application-row";
import { useApplicationsList } from "@/features/applications/hooks/use-applications";
import { useClearApplications } from "@/features/applications/hooks/use-clear-applications";
import { useApplicationsUiStore } from "@/features/applications/stores/applications-ui.store";
import { filterApplications } from "@/features/applications/utils/filter-applications";
import { useRole } from "@/features/auth/context/role-context";
import { ConfirmationModal } from "@/components/shared/confirmation-modal";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
  Table,
  TableBody,
} from "@/components/shared/data-table";
import { fadeIn } from "@/lib/motion/presets";

function ApplicationsPage() {
  const t = useTranslations("applications");
  const prefersReducedMotion = useReducedMotion();
  const { applications, isLoading } = useApplicationsList();
  const filters = useApplicationsUiStore((state) => state.filters);
  const setFilters = useApplicationsUiStore((state) => state.setFilters);
  const resetFilters = useApplicationsUiStore((state) => state.resetFilters);
  const { role } = useRole();
  const { clear, isPending } = useClearApplications();
  const [clearOpen, setClearOpen] = useState(false);

  const canClearApplications =
    role === "super_admin" || role === "admin" || role === "team_lead";

  const filteredApplications = useMemo(
    () => filterApplications(applications, filters),
    [applications, filters]
  );

  const handleClearApplications = async () => {
    try {
      await clear();
      setClearOpen(false);
      toast.success(t("clear.success"));
    } catch {
      setClearOpen(false);
      toast.error(t("clear.failed"));
    }
  };

  return (
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        {canClearApplications && (
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setClearOpen(true)}
            disabled={isPending}
          >
            <Trash2Icon className="size-4" aria-hidden />
            {t("clear.title")}
          </Button>
        )}
      </div>

      <ApplicationFilters
        filters={filters}
        onChange={setFilters}
        onClear={resetFilters}
      />

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border/80 bg-card/70 px-4 py-16 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" aria-hidden />
          {t("loading")}
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/70">
          <EmptyState
            icon={FileTextIcon}
            title={t("empty.title")}
            description={t("empty.description")}
          />
        </div>
      ) : (
        <DataTable className="overflow-hidden rounded-2xl border border-border/80 bg-card/70">
          <Table>
            <DataTableHeader>
              <DataTableRow className="hover:bg-transparent">
                <DataTableHead>{t("table.candidate")}</DataTableHead>
                <DataTableHead>{t("table.position")}</DataTableHead>
                <DataTableHead>{t("table.status")}</DataTableHead>
                <DataTableHead>{t("table.owner")}</DataTableHead>
                <DataTableHead>{t("table.submitted")}</DataTableHead>
                <DataTableHead className="text-right">{t("table.actions")}</DataTableHead>
              </DataTableRow>
            </DataTableHeader>
            <TableBody>
              {filteredApplications.map((application) => (
                <ApplicationRow key={application.id} application={application} />
              ))}
            </TableBody>
          </Table>
        </DataTable>
      )}

      <ConfirmationModal
        open={clearOpen}
        onOpenChange={setClearOpen}
        title={t("clear.confirmTitle")}
        description={t("clear.confirm")}
        confirmLabel={t("clear.confirmAction")}
        cancelLabel={t("clear.cancel")}
        variant="destructive"
        isLoading={isPending}
        onConfirm={() => void handleClearApplications()}
      />
    </motion.div>
  );
}

export { ApplicationsPage };
