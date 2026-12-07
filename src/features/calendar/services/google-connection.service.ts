import { buildServerPrincipal } from "@/features/auth/utils/require-api-permission";
import { resolveServerUser, type ServerUserRecord } from "@/lib/auth/server-user-catalog";
import {
  GOOGLE_CALENDAR_SCOPES,
  type GoogleCalendarOwnerKind,
} from "@/lib/integrations/google-calendar/config";
import {
  buildGoogleCalendarAuthUrl,
  exchangeGoogleCalendarCode,
  isGoogleAuthError,
  refreshGoogleCalendarTokens,
} from "@/lib/integrations/google-calendar/oauth";
import {
  createGoogleOAuthState,
  verifyGoogleOAuthState,
  type GoogleOAuthState,
} from "@/lib/integrations/google-calendar/oauth-state";
import {
  decryptGoogleTokens,
  encryptGoogleTokens,
  type GoogleTokenPayload,
} from "@/lib/integrations/google-calendar/token-crypto";
import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";
import {
  disconnectGoogleConnection,
  getGoogleConnection,
  getGoogleConnectionById,
  listExternalPeople,
  listGoogleConnections,
  markExternalCalendarsRevoked,
  setGoogleConnectionStatus,
  upsertExternalCalendar,
  upsertGoogleConnection,
} from "@/features/calendar/services/calendar-db";
import type {
  GoogleCalendarConnection,
  GoogleConnectionStatus,
} from "@/features/calendar/types/calendar.types";

export class GoogleConnectionError extends Error {
  constructor(
    message: string,
    readonly code: string = "calendar_connection_error",
    readonly status: number = 400
  ) {
    super(message);
  }
}

interface OwnerInput {
  ownerKind: GoogleCalendarOwnerKind;
  ownerUserId?: string;
  externalPersonId?: string;
}

function connectionDedupeKey(input: OwnerInput): string {
  const ownerId = input.ownerKind === "internal" ? input.ownerUserId : input.externalPersonId;
  return `google-connection|${input.ownerKind}|${ownerId ?? ""}`;
}

async function assertCanManageOwner(
  principal: ServerPrincipal,
  input: OwnerInput
): Promise<void> {
  if (principal.impersonationSessionId) {
    throw new GoogleConnectionError(
      "Google accounts cannot be connected during an impersonated session.",
      "impersonation_not_allowed",
      403
    );
  }

  const canManageAll = principal.permissionSet.has("manage_calendar_connections");
  if (input.ownerKind === "external") {
    if (!canManageAll) {
      throw new GoogleConnectionError(
        "You cannot connect an external participant calendar.",
        "forbidden",
        403
      );
    }
    const person = (await listExternalPeople()).find((item) => item.id === input.externalPersonId);
    if (!person) {
      throw new GoogleConnectionError("External participant not found.", "not_found", 404);
    }
    return;
  }

  if (!input.ownerUserId) {
    throw new GoogleConnectionError("Internal calendar owner is required.", "invalid_request");
  }
  if (input.ownerUserId !== principal.userId && !canManageAll) {
    throw new GoogleConnectionError(
      "You cannot connect a Google account for another user.",
      "forbidden",
      403
    );
  }
  const owner = await resolveServerUser({ userId: input.ownerUserId });
  if (!owner || owner.status !== "active") {
    throw new GoogleConnectionError("Internal calendar owner is not active.", "not_found", 404);
  }
}

function assertRequiredScopes(tokens: GoogleTokenPayload, ownerKind: GoogleCalendarOwnerKind): void {
  if (!tokens.scope) return;
  const scope = tokens.scope;
  const hasFreeBusy =
    scope.includes("calendar.freebusy") || scope.includes("https://www.googleapis.com/auth/calendar");
  const hasEvents =
    scope.includes("calendar.events") || scope.includes("https://www.googleapis.com/auth/calendar");
  if (!hasFreeBusy || (ownerKind === "internal" && !hasEvents)) {
    throw new GoogleConnectionError(
      "Google did not grant the Calendar scopes required for scheduling.",
      "insufficient_scope",
      400
    );
  }
}

function googleAccountEmail(
  fromGoogle: string | null,
  owner: ServerUserRecord
): string {
  const email = fromGoogle?.trim().toLowerCase() || owner.email.toLowerCase();
  if (fromGoogle && fromGoogle.trim().toLowerCase() !== owner.email.toLowerCase()) {
    throw new GoogleConnectionError(
      "The connected Google account must match your ATS email address.",
      "google_account_mismatch",
      400
    );
  }
  return email;
}

export async function startGoogleCalendarConnection(
  principal: ServerPrincipal,
  input: OwnerInput
): Promise<{ url: string; state: string }> {
  const ownerKind = input.ownerKind;
  if (ownerKind !== "internal" && ownerKind !== "external") {
    throw new GoogleConnectionError("Unsupported calendar owner.", "invalid_request");
  }

  const ownerUserId = ownerKind === "internal" ? principal.userId : undefined;
  const externalPersonId = ownerKind === "external" ? input.externalPersonId : undefined;
  await assertCanManageOwner(principal, {
    ownerKind,
    ownerUserId,
    externalPersonId,
  });

  const state = createGoogleOAuthState({
    actorId: principal.actorId,
    ownerKind,
    ownerUserId,
    externalPersonId,
  });

  return {
    url: buildGoogleCalendarAuthUrl({ ownerKind, state }),
    state,
  };
}

export async function completeGoogleCalendarConnection(
  code: string,
  stateValue: string
): Promise<GoogleCalendarConnection> {
  const state: GoogleOAuthState | null = verifyGoogleOAuthState(stateValue);
  if (!state || !code) {
    throw new GoogleConnectionError("Invalid or expired Google authorization state.", "invalid_state");
  }

  const actor = await resolveServerUser({ userId: state.actorId });
  if (!actor || actor.status !== "active") {
    throw new GoogleConnectionError("The connected user is no longer active.", "unauthorized", 401);
  }
  const principal = buildServerPrincipal(actor);
  await assertCanManageOwner(principal, {
    ownerKind: state.ownerKind,
    ownerUserId: state.ownerUserId,
    externalPersonId: state.externalPersonId,
  });

  const { tokens, googleAccountEmail: fromGoogle } = await exchangeGoogleCalendarCode(code);
  assertRequiredScopes(tokens, state.ownerKind);

  const now = new Date().toISOString();
  let accountEmail: string;

  if (state.ownerKind === "internal") {
    const owner = await resolveServerUser({ userId: state.ownerUserId });
    if (!owner || owner.status !== "active") {
      throw new GoogleConnectionError("Calendar owner is not active.", "not_found", 404);
    }
    accountEmail = googleAccountEmail(fromGoogle, owner);
  } else {
    const person = (await listExternalPeople()).find((item) => item.id === state.externalPersonId);
    if (!person) {
      throw new GoogleConnectionError("External participant not found.", "not_found", 404);
    }
    // External OAuth is freebusy-only and has no email scope; the ATS contact
    // label is used because no private Google profile data is requested.
    accountEmail = person.email.toLowerCase();
  }

  const connection: GoogleCalendarConnection = {
    id: crypto.randomUUID(),
    ownerKind: state.ownerKind,
    ownerUserId: state.ownerKind === "internal" ? state.ownerUserId ?? null : null,
    externalPersonId: state.ownerKind === "external" ? state.externalPersonId ?? null : null,
    googleAccountEmail: accountEmail,
    calendarId: "primary",
    scopes: tokens.scope ?? GOOGLE_CALENDAR_SCOPES[state.ownerKind].join(" "),
    tokenExpiresAt: tokens.expiryDate ? new Date(tokens.expiryDate).toISOString() : null,
    status: "active",
    lastError: null,
    connectedAt: now,
    updatedAt: now,
    dedupeKey: connectionDedupeKey({
      ownerKind: state.ownerKind,
      ownerUserId: state.ownerUserId,
      externalPersonId: state.externalPersonId,
    }),
  };

  await upsertGoogleConnection({
    connection,
    tokenPayloadEncrypted: encryptGoogleTokens(tokens),
  });

  if (state.ownerKind === "external" && state.externalPersonId) {
    await upsertExternalCalendar({
      id: crypto.randomUUID(),
      externalPersonId: state.externalPersonId,
      googleAccountEmail: accountEmail,
      calendarId: "primary",
      accessStatus: "unverified",
      lastCheckedAt: null,
      connectionId: connection.id,
      createdAt: now,
      updatedAt: now,
    });
  }

  return connection;
}

export async function getActiveGoogleTokens(input: {
  ownerKind: GoogleCalendarOwnerKind;
  ownerUserId?: string;
  externalPersonId?: string;
}): Promise<{ connection: GoogleCalendarConnection; tokens: GoogleTokenPayload }> {
  const record = await getGoogleConnection(input);
  if (!record || record.connection.status === "disconnected" || record.connection.status === "revoked") {
    throw new GoogleConnectionError(
      "Google Calendar is not connected for this participant.",
      "calendar_not_connected",
      409
    );
  }

  try {
    let tokens = decryptGoogleTokens(record.tokenPayloadEncrypted);
    const expiresAt = tokens.expiryDate ?? Date.parse(record.connection.tokenExpiresAt ?? "");
    const expiresSoon = !Number.isFinite(expiresAt) || expiresAt <= Date.now() + 60_000;

    if (expiresSoon) {
      const refreshed = await refreshGoogleCalendarTokens(tokens);
      tokens = refreshed.tokens;
      const now = new Date().toISOString();
      const next: GoogleCalendarConnection = {
        ...record.connection,
        scopes: tokens.scope ?? record.connection.scopes,
        tokenExpiresAt: tokens.expiryDate ? new Date(tokens.expiryDate).toISOString() : null,
        status: "active",
        lastError: null,
        updatedAt: now,
      };
      await upsertGoogleConnection({
        connection: next,
        tokenPayloadEncrypted: encryptGoogleTokens(tokens),
      });
      record.connection = next;
    }

    return { connection: record.connection, tokens };
  } catch (error) {
    if (error instanceof GoogleConnectionError) throw error;

    const denied = isGoogleAuthError(error);
    const status: GoogleConnectionStatus = denied ? "expired" : record.connection.status;
    await setGoogleConnectionFailure(record.connection.id, status, errorMessage(error));
    throw new GoogleConnectionError(
      denied
        ? "Google Calendar access was denied. Reconnect the calendar."
        : "Google Calendar tokens could not be read. Reconnect the calendar.",
      denied ? "calendar_access_denied" : "calendar_token_error",
      denied ? 403 : 409
    );
  }
}

async function setGoogleConnectionFailure(
  id: string,
  status: GoogleConnectionStatus,
  message: string
): Promise<void> {
  await setGoogleConnectionStatus(id, status, message);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 500) : "Unknown Google Calendar error.";
}

export async function markGoogleConnectionAdapterFailure(
  connectionId: string,
  error: unknown
): Promise<void> {
  const denied =
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "calendar_access_denied";
  await setGoogleConnectionStatus(
    connectionId,
    denied ? "revoked" : "expired",
    errorMessage(error)
  );
}

export async function listGoogleConnectionsForPrincipal(
  principal: ServerPrincipal
): Promise<GoogleCalendarConnection[]> {
  if (principal.permissionSet.has("manage_calendar_connections")) {
    const [internal, external] = await Promise.all([
      listGoogleConnections("internal"),
      listGoogleConnections("external"),
    ]);
    return [...internal, ...external];
  }

  const own = await getGoogleConnection({
    ownerKind: "internal",
    ownerUserId: principal.userId,
  });
  return own ? [own.connection] : [];
}

export async function disconnectGoogleConnectionForPrincipal(
  id: string,
  principal: ServerPrincipal
): Promise<void> {
  const record = await getGoogleConnectionById(id);
  if (!record) {
    throw new GoogleConnectionError("Google connection not found.", "not_found", 404);
  }

  await assertCanManageOwner(principal, {
    ownerKind: record.connection.ownerKind,
    ownerUserId: record.connection.ownerUserId ?? undefined,
    externalPersonId: record.connection.externalPersonId ?? undefined,
  });

  await disconnectGoogleConnection(id, "disconnected", null);
  if (record.connection.ownerKind === "external") {
    await markExternalCalendarsRevoked(id, new Date().toISOString());
  }
}
