import type { QueryResultRow } from "pg";

import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";
import {
  ANALYTICS_CHART_TYPES,
  ANALYTICS_DIMENSIONS,
  ANALYTICS_FILTER_KEYS,
  ANALYTICS_PERIOD_PRESETS,
  DEFAULT_ANALYTICS_TEMPLATE_CONFIG,
} from "@/features/analytics/constants/analytics-report-defaults";
import { isAnalyticsPersistenceEnabled } from "@/features/analytics/services/analytics-event-db";
import type {
  AnalyticsReportTemplateGrant,
  AnalyticsTemplatePermission,
} from "@/features/analytics/types/analytics.types";
import type {
  AnalyticsTemplate,
  AnalyticsTemplateConfig,
} from "@/features/analytics/types/report.types";
import { getPostgresPool } from "@/lib/local-db/postgres";

interface TemplatePrincipal {
  userId: string;
  role: ServerPrincipal["role"];
}

interface TemplateRow extends QueryResultRow {
  id: string;
  owner_user_id: string;
  name: string;
  config: unknown;
  visibility: AnalyticsTemplate["visibility"];
  created_at: string;
  updated_at: string;
}

interface GrantRow extends QueryResultRow {
  id: string;
  template_id: string;
  user_id: string | null;
  role_id: string | null;
  permission: AnalyticsTemplatePermission;
  created_at: string;
  updated_at: string;
}

export interface SaveAnalyticsTemplateInput {
  name: string;
  config: AnalyticsTemplateConfig;
  visibility: AnalyticsTemplate["visibility"];
}

function isOneOf<T extends string>(values: readonly T[], value: string): value is T {
  return (values as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : undefined;
}

function cloneDefaultConfig(): AnalyticsTemplateConfig {
  const defaults = DEFAULT_ANALYTICS_TEMPLATE_CONFIG;
  return {
    metricIds: [...defaults.metricIds],
    columnOrder: [...defaults.columnOrder],
    grouping: defaults.grouping,
    chartType: defaults.chartType,
    filters: { ...defaults.filters },
  };
}

/** Strictly parses persisted or submitted config; unknown keys are discarded. */
export function parseAnalyticsTemplateConfig(
  value: unknown
): AnalyticsTemplateConfig | null {
  if (!isRecord(value)) return null;

  const defaults = cloneDefaultConfig();
  const rawMetricIds = value.metricIds ?? defaults.metricIds;
  const rawColumnOrder = value.columnOrder ?? defaults.columnOrder;
  const rawGrouping = value.grouping ?? defaults.grouping;
  const rawChartType = value.chartType ?? defaults.chartType;
  const rawFilters = value.filters ?? defaults.filters;

  if (!Array.isArray(rawMetricIds) || rawMetricIds.length > 50) return null;
  if (!Array.isArray(rawColumnOrder) || rawColumnOrder.length > ANALYTICS_DIMENSIONS.length) {
    return null;
  }
  if (
    typeof rawGrouping !== "string" ||
    !isOneOf(ANALYTICS_DIMENSIONS, rawGrouping) ||
    typeof rawChartType !== "string" ||
    !isOneOf(ANALYTICS_CHART_TYPES, rawChartType) ||
    !isRecord(rawFilters)
  ) {
    return null;
  }

  const metricIds: string[] = [];
  for (const entry of rawMetricIds) {
    if (typeof entry !== "string") return null;
    const id = readString(entry, 100);
    if (!id || metricIds.includes(id)) return null;
    metricIds.push(id);
  }

  const columnOrder: AnalyticsTemplateConfig["columnOrder"] = [];
  for (const entry of rawColumnOrder) {
    if (typeof entry !== "string" || !isOneOf(ANALYTICS_DIMENSIONS, entry)) return null;
    if (!columnOrder.includes(entry)) columnOrder.push(entry);
  }

  const filterDefaults = defaults.filters;
  const preset = rawFilters.preset ?? filterDefaults.preset;
  const date = rawFilters.date ?? filterDefaults.date;
  const from = rawFilters.from ?? filterDefaults.from;
  const to = rawFilters.to ?? filterDefaults.to;
  const monthCount = rawFilters.monthCount ?? filterDefaults.monthCount;

  if (
    typeof preset !== "string" ||
    !isOneOf(ANALYTICS_PERIOD_PRESETS, preset) ||
    typeof date !== "string" ||
    date.length > 64 ||
    typeof from !== "string" ||
    from.length > 64 ||
    typeof to !== "string" ||
    to.length > 64 ||
    typeof monthCount !== "number" ||
    !Number.isInteger(monthCount) ||
    monthCount < 1 ||
    monthCount > 24
  ) {
    return null;
  }

  const filters = { ...filterDefaults };
  for (const key of ANALYTICS_FILTER_KEYS) {
    const value = rawFilters[key] ?? filterDefaults[key];
    if (typeof value !== "string" || value.length > 128) return null;
    filters[key] = value;
  }

  return {
    metricIds,
    columnOrder,
    grouping: rawGrouping,
    chartType: rawChartType,
    filters: {
      ...filters,
      preset,
      date,
      from,
      to,
      monthCount,
    },
  };
}

export function parseSaveAnalyticsTemplateInput(
  raw: unknown
): SaveAnalyticsTemplateInput | null {
  if (!isRecord(raw)) return null;
  const name = readString(raw.name, 200);
  const config = parseAnalyticsTemplateConfig(raw.config);
  const visibility = raw.visibility;
  if (
    !name ||
    !config ||
    (visibility !== "personal" && visibility !== "shared")
  ) {
    return null;
  }
  return { name, config, visibility };
}

function parseStoredConfig(value: unknown): AnalyticsTemplateConfig {
  let parsed: unknown = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return cloneDefaultConfig();
    }
  }
  return parseAnalyticsTemplateConfig(parsed) ?? cloneDefaultConfig();
}

function rowToTemplate(row: TemplateRow): AnalyticsTemplate {
  return {
    id: row.id,
    ownerUserId: row.owner_user_id,
    name: row.name,
    config: parseStoredConfig(row.config),
    visibility: row.visibility,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToGrant(row: GrantRow): AnalyticsReportTemplateGrant {
  return {
    id: row.id,
    templateId: row.template_id,
    userId: row.user_id,
    roleId: row.role_id,
    permission: row.permission,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function grantsForPrincipal(
  grants: readonly AnalyticsReportTemplateGrant[],
  principal: TemplatePrincipal
): AnalyticsReportTemplateGrant[] {
  return grants.filter(
    (grant) =>
      (grant.userId !== null && grant.userId === principal.userId) ||
      (grant.roleId !== null && grant.roleId === principal.role)
  );
}

export function canViewAnalyticsTemplate(
  template: Pick<AnalyticsTemplate, "ownerUserId" | "visibility">,
  grants: readonly AnalyticsReportTemplateGrant[],
  principal: TemplatePrincipal
): boolean {
  if (template.ownerUserId === principal.userId || template.visibility === "shared") {
    return true;
  }
  return grantsForPrincipal(grants, principal).some(
    (grant) => grant.permission === "view" || grant.permission === "edit"
  );
}

export function canEditAnalyticsTemplate(
  template: Pick<AnalyticsTemplate, "ownerUserId">,
  grants: readonly AnalyticsReportTemplateGrant[],
  principal: TemplatePrincipal
): boolean {
  if (template.ownerUserId === principal.userId) return true;
  return grantsForPrincipal(grants, principal).some((grant) => grant.permission === "edit");
}

export function canDeleteAnalyticsTemplate(
  template: Pick<AnalyticsTemplate, "ownerUserId">,
  principal: TemplatePrincipal
): boolean {
  return template.ownerUserId === principal.userId;
}

export function filterVisibleAnalyticsTemplates(
  templates: readonly AnalyticsTemplate[],
  grantsByTemplate: ReadonlyMap<string, readonly AnalyticsReportTemplateGrant[]>,
  principal: TemplatePrincipal
): AnalyticsTemplate[] {
  return templates
    .filter((template) =>
      canViewAnalyticsTemplate(template, grantsByTemplate.get(template.id) ?? [], principal)
    )
    .map((template) => ({
      ...template,
      canEdit: canEditAnalyticsTemplate(
        template,
        grantsByTemplate.get(template.id) ?? [],
        principal
      ),
    }));
}

async function listTemplateRows(): Promise<AnalyticsTemplate[]> {
  if (!isAnalyticsPersistenceEnabled()) return [];
  const result = await getPostgresPool().query<TemplateRow>(
    "SELECT * FROM analytics_report_templates ORDER BY updated_at DESC"
  );
  return result.rows.map(rowToTemplate);
}

async function listGrantRows(): Promise<AnalyticsReportTemplateGrant[]> {
  if (!isAnalyticsPersistenceEnabled()) return [];
  const result = await getPostgresPool().query<GrantRow>(
    "SELECT * FROM analytics_report_template_grants"
  );
  return result.rows.map(rowToGrant);
}

function groupGrants(
  grants: readonly AnalyticsReportTemplateGrant[]
): Map<string, AnalyticsReportTemplateGrant[]> {
  const grouped = new Map<string, AnalyticsReportTemplateGrant[]>();
  for (const grant of grants) {
    const list = grouped.get(grant.templateId) ?? [];
    list.push(grant);
    grouped.set(grant.templateId, list);
  }
  return grouped;
}

async function findTemplateRow(id: string): Promise<AnalyticsTemplate | null> {
  if (!isAnalyticsPersistenceEnabled()) return null;
  const result = await getPostgresPool().query<TemplateRow>(
    "SELECT * FROM analytics_report_templates WHERE id = $1",
    [id]
  );
  const row = result.rows[0];
  return row ? rowToTemplate(row) : null;
}

async function listTemplateGrants(id: string): Promise<AnalyticsReportTemplateGrant[]> {
  if (!isAnalyticsPersistenceEnabled()) return [];
  const result = await getPostgresPool().query<GrantRow>(
    "SELECT * FROM analytics_report_template_grants WHERE template_id = $1",
    [id]
  );
  return result.rows.map(rowToGrant);
}

export async function listAnalyticsTemplates(
  principal: TemplatePrincipal
): Promise<AnalyticsTemplate[]> {
  const [templates, grants] = await Promise.all([listTemplateRows(), listGrantRows()]);
  return filterVisibleAnalyticsTemplates(templates, groupGrants(grants), principal);
}

export async function getAnalyticsTemplateForPrincipal(
  id: string,
  principal: TemplatePrincipal
): Promise<AnalyticsTemplate | null> {
  const template = await findTemplateRow(id);
  if (!template) return null;
  const grants = await listTemplateGrants(id);
  if (!canViewAnalyticsTemplate(template, grants, principal)) return null;

  return { ...template, canEdit: canEditAnalyticsTemplate(template, grants, principal) };
}

export async function createAnalyticsTemplate(
  input: SaveAnalyticsTemplateInput,
  principal: TemplatePrincipal
): Promise<AnalyticsTemplate> {
  const config = parseAnalyticsTemplateConfig(input.config) ?? cloneDefaultConfig();
  const name = readString(input.name, 200);
  if (!name) throw new Error("A template name is required.");

  const now = new Date().toISOString();
  const template: AnalyticsTemplate = {
    id: crypto.randomUUID(),
    ownerUserId: principal.userId,
    name,
    config,
    visibility: input.visibility,
    createdAt: now,
    updatedAt: now,
    canEdit: true,
  };

  if (isAnalyticsPersistenceEnabled()) {
    await getPostgresPool().query(
      `INSERT INTO analytics_report_templates (
        id, owner_user_id, name, config, visibility, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        template.id,
        template.ownerUserId,
        template.name,
        JSON.stringify(template.config),
        template.visibility,
        template.createdAt,
        template.updatedAt,
      ]
    );
  }

  return template;
}

export async function updateAnalyticsTemplate(
  id: string,
  input: SaveAnalyticsTemplateInput,
  principal: TemplatePrincipal
): Promise<AnalyticsTemplate | null> {
  const template = await findTemplateRow(id);
  if (!template) return null;
  const grants = await listTemplateGrants(id);
  if (!canEditAnalyticsTemplate(template, grants, principal)) return null;

  const name = readString(input.name, 200);
  const config = parseAnalyticsTemplateConfig(input.config);
  if (!name || !config) return null;

  const updated: AnalyticsTemplate = {
    ...template,
    name,
    config,
    visibility: input.visibility,
    updatedAt: new Date().toISOString(),
    canEdit: true,
  };

  if (isAnalyticsPersistenceEnabled()) {
    await getPostgresPool().query(
      `UPDATE analytics_report_templates
       SET name = $1, config = $2, visibility = $3, updated_at = $4
       WHERE id = $5`,
      [
        updated.name,
        JSON.stringify(updated.config),
        updated.visibility,
        updated.updatedAt,
        updated.id,
      ]
    );
  }

  return updated;
}

export async function deleteAnalyticsTemplate(
  id: string,
  principal: TemplatePrincipal
): Promise<boolean> {
  const template = await findTemplateRow(id);
  if (!template) return false;
  if (!canDeleteAnalyticsTemplate(template, principal)) return false;

  if (isAnalyticsPersistenceEnabled()) {
    await getPostgresPool().query("DELETE FROM analytics_report_templates WHERE id = $1", [id]);
  }
  return true;
}
