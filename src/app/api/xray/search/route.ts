import { NextResponse } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import {
  toPublicXRayError,
  XRayServiceError,
} from "@/features/xray/utils/errors";
import { runXRaySearch } from "@/features/xray/utils/search";
import { isXRaySearchProviderId } from "@/features/xray/types/xray.types";
import {
  normalizeXRayFilters,
  normalizeXRaySourcePages,
} from "@/features/xray/utils/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface XRaySearchRequestBody {
  filters?: unknown;
  provider?: unknown;
  sourcePages?: unknown;
}

export async function POST(request: Request): Promise<NextResponse> {
  const startedAt = Date.now();
  const auth = await requireApiPermission("use_xray");
  if (!auth.ok) {
    return auth.response;
  }

  try {
    let body: XRaySearchRequestBody;
    try {
      body = (await request.json()) as XRaySearchRequestBody;
    } catch {
      throw new XRayServiceError(
        "EMPTY_FILTERS",
        "Некоректний запит. Заповніть форму пошуку і спробуйте знову.",
        400
      );
    }

    const provider = isXRaySearchProviderId(body.provider)
      ? body.provider
      : "serper";
    const filters = normalizeXRayFilters(body.filters);
    const sourcePages = normalizeXRaySourcePages(body.sourcePages);
    const payload = await runXRaySearch(provider, filters, sourcePages);

    return NextResponse.json({
      ok: true,
      provider,
      durationMs: Date.now() - startedAt,
      ...payload,
    });
  } catch (error) {
    const publicError = toPublicXRayError(error);
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: publicError.code,
          message: publicError.message,
        },
      },
      { status: publicError.status }
    );
  }
}
