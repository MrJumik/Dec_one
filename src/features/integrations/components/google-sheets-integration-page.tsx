"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeftIcon,
  CableIcon,
  CheckCircle2Icon,
  DownloadIcon,
  EyeIcon,
  Loader2Icon,
  SheetIcon,
  XCircleIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  IntegrationStatusBadge,
  useFormattedLastSync,
} from "@/features/integrations/components/integration-status-badge";
import { GoogleSheetsPreviewTable } from "@/features/integrations/components/google-sheets-preview-table";
import { useGoogleSheetsIntegration } from "@/features/integrations/hooks/use-google-sheets-integration";
import type { GoogleSheetsConnectionSnapshot } from "@/features/integrations/types/google-sheets.types";
import { useDetailBreadcrumbLabel } from "@/hooks/use-detail-breadcrumb-label";
import type { GoogleSheetsPreviewCandidate } from "@/lib/google/google-sheets.types";
import { ROUTES } from "@/lib/constants/routes";
import { fadeIn } from "@/lib/motion/presets";
import { cn } from "@/lib/utils";

type PendingAction = "test" | "preview" | "import-selected" | "import-all" | null;

type ConnectionFeedback = {
  ok: boolean;
  message: string;
} | null;

function GoogleSheetsIntegrationPage() {
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("integrations");
  const tSheets = useTranslations("integrations.googleSheets");
  const prefersReducedMotion = useReducedMotion();
  const {
    integration,
    connectionSnapshot,
    testConnection,
    previewCandidates,
    importCandidates,
  } = useGoogleSheetsIntegration();

  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [connectionFeedback, setConnectionFeedback] = useState<ConnectionFeedback>(null);
  const [previewRows, setPreviewRows] = useState<GoogleSheetsPreviewCandidate[]>([]);
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<GoogleSheetsConnectionSnapshot | null>(
    connectionSnapshot,
  );

  useDetailBreadcrumbLabel(pathname, integration ? t(integration.nameKey) : undefined);

  useEffect(() => {
    if (!integration) {
      router.replace(ROUTES.INTEGRATIONS);
    }
  }, [integration, router]);

  useEffect(() => {
    if (connectionSnapshot) {
      setSnapshot(connectionSnapshot);
    }
  }, [connectionSnapshot]);

  const lastSyncLabel = useFormattedLastSync(integration?.lastSyncAt ?? null);
  const importableRowIds = useMemo(
    () => previewRows.filter((row) => row.importStatus === "new").map((row) => row.id),
    [previewRows],
  );

  if (!integration) {
    return null;
  }

  const isBusy = pendingAction !== null;
  const displaySnapshot = snapshot ?? connectionSnapshot;

  const applyImportResults = (
    results: Array<{
      rowId: string;
      status: "imported" | "duplicate" | "failed" | "skipped";
      applicationId?: string;
      duplicateApplicationId?: string;
      error?: string;
    }>,
  ) => {
    setPreviewRows((current) =>
      current.map((row) => {
        const result = results.find((entry) => entry.rowId === row.id);
        if (!result) {
          return row;
        }

        if (result.status === "imported") {
          return {
            ...row,
            importStatus: "imported" as const,
            isNew: false,
            importedApplicationId: result.applicationId,
          };
        }

        if (result.status === "duplicate") {
          return {
            ...row,
            importStatus: "duplicate" as const,
            isNew: false,
            duplicateApplicationId: result.duplicateApplicationId,
          };
        }

        if (result.status === "failed") {
          return {
            ...row,
            importStatus: "failed" as const,
            error: result.error,
          };
        }

        return row;
      }),
    );
    setSelectedRowIds([]);
  };

  const handleTestConnection = async () => {
    setPendingAction("test");
    setConnectionFeedback(null);

    try {
      const result = await testConnection();

      setConnectionFeedback({
        ok: result.ok,
        message: result.ok ? tSheets("connection.connected") : result.message,
      });

      if (result.snapshot) {
        setSnapshot(result.snapshot);
      }
    } catch {
      setConnectionFeedback({
        ok: false,
        message: tSheets("connection.failed"),
      });
    } finally {
      setPendingAction(null);
    }
  };

  const handlePreviewCandidates = async () => {
    setPendingAction("preview");
    setPreviewError(null);

    try {
      const result = await previewCandidates();

      if (!result.ok) {
        setPreviewError(result.message);
        setPreviewRows([]);
        setSelectedRowIds([]);
        return;
      }

      if (result.snapshot) {
        setSnapshot(result.snapshot);
      }

      setPreviewRows(result.candidates);
      setSelectedRowIds(
        result.candidates
          .filter((candidate) => candidate.importStatus === "new")
          .map((candidate) => candidate.id),
      );
    } catch {
      setPreviewError(tSheets("preview.loadFailed"));
      setPreviewRows([]);
      setSelectedRowIds([]);
    } finally {
      setPendingAction(null);
    }
  };

  const handleImport = async (mode: "selected" | "all_new") => {
    setPendingAction(mode === "selected" ? "import-selected" : "import-all");

    try {
      const result = await importCandidates({
        mode,
        rowIds: mode === "selected" ? selectedRowIds : undefined,
      });

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      applyImportResults(result.results);

      toast.success(
        tSheets("import.toastSummary", {
          imported: result.summary.imported,
          duplicates: result.summary.duplicates,
          failed: result.summary.failed,
        }),
      );
    } catch {
      toast.error(tSheets("import.failed"));
    } finally {
      setPendingAction(null);
    }
  };

  const handleToggleRow = (rowId: string, checked: boolean) => {
    setSelectedRowIds((current) =>
      checked ? [...new Set([...current, rowId])] : current.filter((id) => id !== rowId),
    );
  };

  const handleToggleAll = (checked: boolean) => {
    setSelectedRowIds(checked ? importableRowIds : []);
  };

  return (
    <motion.div
      className="mx-auto max-w-6xl space-y-6 pb-8"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 rounded-xl text-muted-foreground hover:text-foreground"
        render={<Link href={ROUTES.INTEGRATIONS} />}
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        {tSheets("back")}
      </Button>

      <div className="rounded-2xl border border-border/80 bg-card/60 p-6 backdrop-blur-sm md:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "flex size-14 shrink-0 items-center justify-center rounded-2xl",
                integration.accentClass,
              )}
            >
              <SheetIcon className="size-7" aria-hidden />
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {t(integration.nameKey)}
                </h1>
                <IntegrationStatusBadge status={integration.status} />
              </div>
              <p className="max-w-2xl text-sm text-muted-foreground">
                {tSheets("pageDescription")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="rounded-xl"
              disabled={isBusy}
              onClick={() => void handleTestConnection()}
            >
              {pendingAction === "test" ? (
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
              ) : (
                <CableIcon className="size-4" aria-hidden />
              )}
              {tSheets("actions.testConnection")}
            </Button>

            <Button
              variant="outline"
              className="rounded-xl"
              disabled={isBusy}
              onClick={() => void handlePreviewCandidates()}
            >
              {pendingAction === "preview" ? (
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
              ) : (
                <EyeIcon className="size-4" aria-hidden />
              )}
              {tSheets("actions.previewCandidates")}
            </Button>

            <Button
              className="rounded-xl"
              disabled={isBusy || selectedRowIds.length === 0}
              onClick={() => void handleImport("selected")}
            >
              {pendingAction === "import-selected" ? (
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
              ) : (
                <DownloadIcon className="size-4" aria-hidden />
              )}
              {tSheets("actions.importSelected")}
            </Button>

            <Button
              variant="secondary"
              className="rounded-xl"
              disabled={isBusy || importableRowIds.length === 0}
              onClick={() => void handleImport("all_new")}
            >
              {pendingAction === "import-all" ? (
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
              ) : (
                <DownloadIcon className="size-4" aria-hidden />
              )}
              {tSheets("actions.importAllNew")}
            </Button>
          </div>
        </div>
      </div>

      {connectionFeedback ? (
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm",
            connectionFeedback.ok
              ? "border-success/30 bg-success/10 text-success"
              : "border-destructive/30 bg-destructive/10 text-destructive",
          )}
          role="status"
        >
          {connectionFeedback.ok ? (
            <CheckCircle2Icon className="size-5 shrink-0" aria-hidden />
          ) : (
            <XCircleIcon className="size-5 shrink-0" aria-hidden />
          )}
          <span className="font-medium">{connectionFeedback.message}</span>
        </div>
      ) : null}

      <Card className="border-border/80 bg-card/70">
        <CardHeader>
          <CardTitle>{tSheets("connectionTitle")}</CardTitle>
          <CardDescription>{tSheets("connectionDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tSheets("connectionStatusLabel")}
              </dt>
              <dd className="mt-2">
                <IntegrationStatusBadge status={integration.status} />
              </dd>
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tSheets("fields.spreadsheetTitle")}
              </dt>
              <dd className="mt-2 text-sm font-medium text-foreground">
                {displaySnapshot?.spreadsheetTitle || tSheets("notConfigured")}
              </dd>
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tSheets("fields.sheetName")}
              </dt>
              <dd className="mt-2 text-sm font-medium text-foreground">
                {displaySnapshot?.sheetName || tSheets("notConfigured")}
              </dd>
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tSheets("fields.totalRows")}
              </dt>
              <dd className="mt-2 text-sm font-medium tabular-nums text-foreground">
                {displaySnapshot ? displaySnapshot.totalRows : "—"}
              </dd>
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3 sm:col-span-2 lg:col-span-2">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {tSheets("lastSyncLabel")}
              </dt>
              <dd className="mt-2 text-sm font-medium text-foreground">{lastSyncLabel}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card/70">
        <CardHeader>
          <CardTitle>{tSheets("preview.title")}</CardTitle>
          <CardDescription>{tSheets("preview.description")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {pendingAction === "preview" ||
          pendingAction === "import-selected" ||
          pendingAction === "import-all" ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-border/70 bg-muted/10 px-4 py-10 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" aria-hidden />
              {pendingAction === "preview"
                ? tSheets("preview.loading")
                : tSheets("import.loading")}
            </div>
          ) : previewError ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {previewError}
            </div>
          ) : previewRows.length > 0 ? (
            <GoogleSheetsPreviewTable
              candidates={previewRows}
              selectedRowIds={selectedRowIds}
              onToggleRow={handleToggleRow}
              onToggleAll={handleToggleAll}
            />
          ) : (
            <p className="rounded-xl border border-dashed border-border/70 bg-muted/10 px-4 py-8 text-center text-sm text-muted-foreground">
              {tSheets("preview.placeholder")}
            </p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

export { GoogleSheetsIntegrationPage };
