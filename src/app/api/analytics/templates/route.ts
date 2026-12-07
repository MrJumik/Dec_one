import { NextResponse } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import {
  createAnalyticsTemplate,
  listAnalyticsTemplates,
  parseSaveAnalyticsTemplateInput,
} from "@/features/analytics/services/analytics-template.service";
import { apiError } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const auth = await requireApiPermission("view_analytics");
  if (!auth.ok) return auth.response;

  try {
    const data = await listAnalyticsTemplates(auth.principal);
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    console.error("[Analytics] Failed to list report templates:", error);
    return apiError("template_list_failed", "Failed to load report templates.", 500);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireApiPermission("create_report_templates");
  if (!auth.ok) return auth.response;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return apiError("invalid_request", "Invalid request body.", 400);
  }

  const input = parseSaveAnalyticsTemplateInput(raw);
  if (!input) {
    return apiError("invalid_request", "Invalid report template payload.", 400);
  }

  try {
    const data = await createAnalyticsTemplate(input, auth.principal);
    return NextResponse.json({ ok: true, data }, { status: 201 });
  } catch (error) {
    console.error("[Analytics] Failed to create report template:", error);
    return apiError("template_create_failed", "Failed to save report template.", 500);
  }
}
