import { NextResponse } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { checkXRayUrlsAvailability } from "@/features/xray/utils/url-status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireApiPermission("use_xray");
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = (await request.json()) as { urls?: unknown };
    const urls = Array.isArray(body.urls)
      ? body.urls.filter((item): item is string => typeof item === "string")
      : [];
    const statuses = await checkXRayUrlsAvailability(urls);

    return NextResponse.json({ ok: true, statuses });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "UNKNOWN",
          message: "Не вдалося перевірити доступність сторінок.",
        },
      },
      { status: 500 }
    );
  }
}
