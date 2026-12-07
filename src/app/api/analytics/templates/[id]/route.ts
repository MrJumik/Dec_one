import { NextResponse } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import {
  deleteAnalyticsTemplate,
  getAnalyticsTemplateForPrincipal,
  parseSaveAnalyticsTemplateInput,
  updateAnalyticsTemplate,
} from "@/features/analytics/services/analytics-template.service";
import { apiError } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const auth = await requireApiPermission("view_analytics");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!id || id.length > 128) {
    return apiError("invalid_request", "Invalid template id.", 400);
  }

  try {
    const data = await getAnalyticsTemplateForPrincipal(id, auth.principal);
    if (!data) return apiError("not_found", "Report template not found.", 404);
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    console.error("[Analytics] Failed to load report template:", error);
    return apiError("template_read_failed", "Failed to load report template.", 500);
  }
}

export async function PUT(request: Request, context: RouteContext): Promise<NextResponse> {
  const auth = await requireApiPermission("edit_report_templates");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!id || id.length > 128) {
    return apiError("invalid_request", "Invalid template id.", 400);
  }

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
    const data = await updateAnalyticsTemplate(id, input, auth.principal);
    if (!data) return apiError("not_found", "Report template not found.", 404);
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    console.error("[Analytics] Failed to update report template:", error);
    return apiError("template_update_failed", "Failed to update report template.", 500);
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<NextResponse> {
  const auth = await requireApiPermission("delete_report_templates");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!id || id.length > 128) {
    return apiError("invalid_request", "Invalid template id.", 400);
  }

  try {
    const deleted = await deleteAnalyticsTemplate(id, auth.principal);
    if (!deleted) return apiError("not_found", "Report template not found.", 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Analytics] Failed to delete report template:", error);
    return apiError("template_delete_failed", "Failed to delete report template.", 500);
  }
}
