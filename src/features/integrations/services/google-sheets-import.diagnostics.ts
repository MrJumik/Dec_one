const LOG_PREFIX = "[GoogleSheetsImport]";

interface GoogleSheetsImportCreateCallMetadata {
  questionnaireKeyCount: number;
  hasVacancy: boolean;
  hasSource: boolean;
}

interface GoogleSheetsImportCreateCallInput {
  fullName: string;
  phone: string;
  email: string;
  vacancy: string;
  source: string;
  questionnaire: Record<string, string>;
}

export interface GoogleSheetsImportDebugInfo {
  googleSpreadsheetConfigured: boolean;
  sheetNames: string[];
  rawRowCount: number;
  mappedRowCount: number;
  filteredImportRowCount: number;
  importMode: "selected" | "all_new";
  selectedRowIds: string[];
  createCalls: GoogleSheetsImportCreateCallDebug[];
  exceptions: GoogleSheetsImportExceptionDebug[];
  steps: GoogleSheetsImportStepDebug[];
}

export interface GoogleSheetsImportCreateCallDebug {
  timestamp: string;
  input: GoogleSheetsImportCreateCallMetadata;
  result?: {
    applicationId: string;
  };
  error?: {
    name: string;
    message: string;
    code?: string;
  };
}

export interface GoogleSheetsImportExceptionDebug {
  timestamp: string;
  context: string;
  name: string;
  message: string;
  code?: string;
}

export interface GoogleSheetsImportStepDebug {
  timestamp: string;
  step: string;
  data?: unknown;
}

let activeCollector: GoogleSheetsImportDebugCollector | null = null;

export function isGoogleSheetsImportDebugEnabled(): boolean {
  return process.env.NODE_ENV === "development";
}

export function startGoogleSheetsImportDebug(
  mode: "selected" | "all_new",
  rowIds: string[] | undefined,
): GoogleSheetsImportDebugCollector {
  const collector = new GoogleSheetsImportDebugCollector(mode, rowIds ?? []);
  activeCollector = collector;
  return collector;
}

export function finishGoogleSheetsImportDebug(): GoogleSheetsImportDebugInfo | undefined {
  const snapshot = activeCollector?.snapshot();
  activeCollector = null;
  return snapshot;
}

export function getActiveGoogleSheetsImportDebugCollector(): GoogleSheetsImportDebugCollector | null {
  return activeCollector;
}

function toCreateCallMetadata(
  input: GoogleSheetsImportCreateCallInput,
): GoogleSheetsImportCreateCallMetadata {
  return {
    questionnaireKeyCount: Object.keys(input.questionnaire).length,
    hasVacancy: Boolean(input.vacancy?.trim()),
    hasSource: Boolean(input.source?.trim()),
  };
}

function formatError(error: unknown): { name: string; message: string; code?: string } {
  if (error instanceof Error) {
    const record = error as Error & { code?: string };
    return {
      name: record.name,
      message: record.message,
      code: record.code,
    };
  }

  return {
    name: "UnknownError",
    message: String(error),
  };
}

function formatErrorForLog(formatted: { message: string; code?: string }): string {
  return formatted.code ? `${formatted.message} (${formatted.code})` : formatted.message;
}

export class GoogleSheetsImportDebugCollector {
  private readonly startedAt = new Date().toISOString();
  private sheetNames: string[] = [];
  private rawRowCount = 0;
  private mappedRowCount = 0;
  private filteredImportRowCount = 0;
  private readonly createCalls: GoogleSheetsImportCreateCallDebug[] = [];
  private readonly exceptions: GoogleSheetsImportExceptionDebug[] = [];
  private readonly steps: GoogleSheetsImportStepDebug[] = [];

  constructor(
    private readonly importMode: "selected" | "all_new",
    private readonly selectedRowIds: string[],
  ) {
    this.recordStep("import.start", {
      startedAt: this.startedAt,
      importMode: this.importMode,
      selectedRowIds: this.selectedRowIds,
    });
  }

  logSpreadsheetId(spreadsheetId: string | undefined): void {
    const configured = Boolean(spreadsheetId?.trim());
    console.info(`${LOG_PREFIX} GOOGLE_SPREADSHEET_ID configured:`, configured);
    this.recordStep("env.googleSpreadsheetId", { configured });
  }

  logSheetNames(sheetNames: string[]): void {
    this.sheetNames = sheetNames;
    console.info(`${LOG_PREFIX} getSheetNames() returned ${sheetNames.length} sheet(s)`);
    this.recordStep("google.getSheetNames", { count: sheetNames.length });
  }

  logRawRows(_sheetName: string, rawRows: string[][]): void {
    this.rawRowCount = rawRows.length;
    console.info(`${LOG_PREFIX} getRows() returned ${rawRows.length} row(s)`);
    this.recordStep("google.getRows", { rawRowCount: rawRows.length });
  }

  logMappedRows(mappedRows: unknown[]): void {
    this.mappedRowCount = mappedRows.length;
    console.info(`${LOG_PREFIX} mapRowsToImportRows() returned ${mappedRows.length} row(s)`);
    this.recordStep("mapper.mapRowsToImportRows", { mappedRowCount: mappedRows.length });
  }

  logFilteredImportRows(importRows: unknown[]): void {
    this.filteredImportRowCount = importRows.length;
    console.info(
      `${LOG_PREFIX} filterRowsForImport() returned ${importRows.length} row(s) for mode=${this.importMode}`,
    );
    this.recordStep("import.filterRowsForImport", {
      filteredImportRowCount: importRows.length,
      importMode: this.importMode,
      selectedRowIds: this.selectedRowIds,
    });
  }

  logCreateCallStart(input: GoogleSheetsImportCreateCallInput): GoogleSheetsImportCreateCallDebug {
    const entry: GoogleSheetsImportCreateCallDebug = {
      timestamp: new Date().toISOString(),
      input: toCreateCallMetadata(input),
    };

    this.createCalls.push(entry);
    console.info(`${LOG_PREFIX} applicationRepository.create() called`, entry.input);
    this.recordStep("repository.application.create.start", entry);
    return entry;
  }

  logCreateCallSuccess(
    entry: GoogleSheetsImportCreateCallDebug,
    result: { id: string; candidateName: string },
  ): void {
    entry.result = {
      applicationId: result.id,
    };
    console.info(`${LOG_PREFIX} applicationRepository.create() succeeded`, entry.result);
    this.recordStep("repository.application.create.success", entry);
  }

  logCreateCallError(
    entry: GoogleSheetsImportCreateCallDebug,
    error: unknown,
  ): void {
    entry.error = formatError(error);
    this.logException("applicationRepository.create()", error);
  }

  logException(context: string, error: unknown): void {
    const formatted = formatError(error);
    console.error(`${LOG_PREFIX} exception in ${context}:`, formatErrorForLog(formatted));

    this.exceptions.push({
      timestamp: new Date().toISOString(),
      context,
      ...formatted,
    });
    this.recordStep("exception", { context, ...formatted });
  }

  recordStep(step: string, data?: unknown): void {
    this.steps.push({
      timestamp: new Date().toISOString(),
      step,
      data,
    });
  }

  snapshot(): GoogleSheetsImportDebugInfo {
    return {
      googleSpreadsheetConfigured: Boolean(process.env.GOOGLE_SPREADSHEET_ID?.trim()),
      sheetNames: this.sheetNames,
      rawRowCount: this.rawRowCount,
      mappedRowCount: this.mappedRowCount,
      filteredImportRowCount: this.filteredImportRowCount,
      importMode: this.importMode,
      selectedRowIds: this.selectedRowIds,
      createCalls: this.createCalls,
      exceptions: this.exceptions,
      steps: this.steps,
    };
  }
}

export function logApplicationRepositoryCreate(
  input: GoogleSheetsImportCreateCallInput,
): GoogleSheetsImportCreateCallDebug | null {
  const collector = getActiveGoogleSheetsImportDebugCollector();
  if (!collector) {
    console.info("[applicationRepository.create] called", toCreateCallMetadata(input));
    return null;
  }

  return collector.logCreateCallStart(input);
}

export function logApplicationRepositoryCreateSuccess(
  entry: GoogleSheetsImportCreateCallDebug | null,
  result: { id: string; candidateName: string },
): void {
  if (entry) {
    getActiveGoogleSheetsImportDebugCollector()?.logCreateCallSuccess(entry, result);
    return;
  }

  console.info("[applicationRepository.create] succeeded", { applicationId: result.id });
}

export function logApplicationRepositoryCreateError(
  entry: GoogleSheetsImportCreateCallDebug | null,
  error: unknown,
): void {
  if (entry) {
    getActiveGoogleSheetsImportDebugCollector()?.logCreateCallError(entry, error);
    return;
  }

  const formatted = formatError(error);
  console.error("[applicationRepository.create] failed:", formatErrorForLog(formatted));
}
