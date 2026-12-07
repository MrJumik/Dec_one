import {
  readBaseAccessValue,
  writeBaseAccessValue,
} from "@/lib/local-db/store";

export interface UserBaseAccessOverride {
  hasOverride: boolean;
  baseIds: string[] | null;
}

function encodeBaseIds(baseIds: string[] | null): string | null {
  return baseIds ? JSON.stringify(baseIds) : null;
}

export async function getUserBaseAccessOverride(
  userId: string
): Promise<UserBaseAccessOverride> {
  const encoded = await readBaseAccessValue(userId);

  if (encoded === undefined) {
    return { hasOverride: false, baseIds: null };
  }

  return {
    hasOverride: true,
    baseIds: encoded ? (JSON.parse(encoded) as string[]) : null,
  };
}

export async function setUserBaseAccessOverride(
  userId: string,
  baseIds: string[] | null
): Promise<void> {
  await writeBaseAccessValue(
    userId,
    encodeBaseIds(baseIds),
    new Date().toISOString()
  );
}
