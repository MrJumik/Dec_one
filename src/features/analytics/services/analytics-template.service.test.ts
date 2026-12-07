import { describe, expect, it } from "vitest";

import { DEFAULT_ANALYTICS_TEMPLATE_CONFIG } from "@/features/analytics/constants/analytics-report-defaults";
import type { AnalyticsReportTemplateGrant } from "@/features/analytics/types/analytics.types";
import type { AnalyticsTemplate } from "@/features/analytics/types/report.types";
import {
  canDeleteAnalyticsTemplate,
  canEditAnalyticsTemplate,
  canViewAnalyticsTemplate,
  filterVisibleAnalyticsTemplates,
  parseAnalyticsTemplateConfig,
  parseSaveAnalyticsTemplateInput,
} from "@/features/analytics/services/analytics-template.service";

const principal = { userId: "user-1", role: "recruiter" as const };

function template(overrides: Partial<AnalyticsTemplate> = {}): AnalyticsTemplate {
  return {
    id: "template-1",
    ownerUserId: "user-2",
    name: "Weekly report",
    config: {
      ...DEFAULT_ANALYTICS_TEMPLATE_CONFIG,
      columnOrder: [...DEFAULT_ANALYTICS_TEMPLATE_CONFIG.columnOrder],
      filters: { ...DEFAULT_ANALYTICS_TEMPLATE_CONFIG.filters },
    },
    visibility: "personal",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function grant(
  permission: AnalyticsReportTemplateGrant["permission"],
  fields: Partial<AnalyticsReportTemplateGrant> = {}
): AnalyticsReportTemplateGrant {
  return {
    id: `grant-${permission}`,
    templateId: "template-1",
    userId: null,
    roleId: null,
    permission,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...fields,
  };
}

describe("analytics template permissions", () => {
  it("always lets the owner view, edit and delete", () => {
    const owned = template({ ownerUserId: principal.userId });
    expect(canViewAnalyticsTemplate(owned, [], principal)).toBe(true);
    expect(canEditAnalyticsTemplate(owned, [], principal)).toBe(true);
    expect(canDeleteAnalyticsTemplate(owned, principal)).toBe(true);
  });

  it("lets everyone view shared templates but only granted users edit them", () => {
    const shared = template({ visibility: "shared" });
    expect(canViewAnalyticsTemplate(shared, [], principal)).toBe(true);
    expect(canEditAnalyticsTemplate(shared, [], principal)).toBe(false);
    expect(canEditAnalyticsTemplate(shared, [grant("edit", { userId: principal.userId })], principal)).toBe(true);
    expect(canDeleteAnalyticsTemplate(shared, principal)).toBe(false);
  });

  it("honors user and role grants for view and edit", () => {
    const personal = template();
    expect(canViewAnalyticsTemplate(personal, [grant("view", { userId: principal.userId })], principal)).toBe(true);
    expect(canViewAnalyticsTemplate(personal, [grant("edit", { roleId: principal.role })], principal)).toBe(true);
    expect(canViewAnalyticsTemplate(personal, [grant("view", { userId: "someone-else" })], principal)).toBe(false);
    expect(canEditAnalyticsTemplate(personal, [grant("view", { userId: principal.userId })], principal)).toBe(false);
  });

  it("lists only visible templates and flags editable ones", () => {
    const owned = template({ id: "owned", ownerUserId: principal.userId });
    const shared = template({ id: "shared", visibility: "shared" });
    const granted = template({ id: "granted" });
    const hidden = template({ id: "hidden" });

    const grants = new Map([
      ["granted", [grant("view", { userId: principal.userId })]],
      ["hidden", []],
    ]);
    const visible = filterVisibleAnalyticsTemplates([owned, shared, granted, hidden], grants, principal);

    expect(visible.map((item) => item.id)).toEqual(["owned", "shared", "granted"]);
    expect(visible.find((item) => item.id === "granted")?.canEdit).toBe(false);
    expect(visible.find((item) => item.id === "owned")?.canEdit).toBe(true);
  });
});

describe("analytics template config parsing", () => {
  it("rejects invalid dimensions and chart types", () => {
    expect(parseAnalyticsTemplateConfig({ grouping: "unknown" })).toBeNull();
    expect(
      parseAnalyticsTemplateConfig({
        ...DEFAULT_ANALYTICS_TEMPLATE_CONFIG,
        chartType: "scatter",
      })
    ).toBeNull();
  });

  it("deduplicates column order and preserves typed filter values", () => {
    const parsed = parseAnalyticsTemplateConfig({
      ...DEFAULT_ANALYTICS_TEMPLATE_CONFIG,
      columnOrder: ["recruiter", "recruiter", "source"],
      grouping: "source",
    });

    expect(parsed?.columnOrder).toEqual(["recruiter", "source"]);
    expect(parsed?.grouping).toBe("source");
    expect(parsed?.filters.preset).toBe("month");
  });

  it("validates the full save payload", () => {
    expect(
      parseSaveAnalyticsTemplateInput({
        name: "  Hires  ",
        visibility: "shared",
        config: DEFAULT_ANALYTICS_TEMPLATE_CONFIG,
      })
    ).toMatchObject({ name: "Hires", visibility: "shared" });
    expect(
      parseSaveAnalyticsTemplateInput({
        name: "",
        visibility: "shared",
        config: DEFAULT_ANALYTICS_TEMPLATE_CONFIG,
      })
    ).toBeNull();
  });
});
