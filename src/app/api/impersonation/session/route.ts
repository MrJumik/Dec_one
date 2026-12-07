import { headers } from "next/headers";
import { NextResponse } from "next/server";

import {
  IMPERSONATION_HEADER,
  readServerPrincipal,
} from "@/features/auth/utils/require-api-permission";
import { readImpersonationToken } from "@/lib/auth/session-token";

export async function GET() {
  const auth = await readServerPrincipal();
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.principal.impersonationSessionId) {
    return NextResponse.json(
      { code: "forbidden", message: "No active impersonation session." },
      { status: 403 }
    );
  }

  const meta = readImpersonationToken(
    (await headers()).get(IMPERSONATION_HEADER)
  );
  if (!meta) {
    return NextResponse.json(
      { code: "unauthorized", message: "Impersonation session is invalid or expired." },
      { status: 401 }
    );
  }

  return NextResponse.json(
    {
      meta,
      user: {
        id: meta.targetId,
        email: meta.targetEmail,
        fullName: meta.targetName,
        initials: meta.targetInitials,
        role: meta.targetRole,
        avatarColor: meta.targetAvatarColor,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
