import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

import {
  readCredentialHash,
  writeCredentialHash,
} from "@/lib/local-db/store";

const HASH_PREFIX = "scrypt";
const SALT_BYTES = 16;
const KEY_LENGTH = 64;

export function hashLocalPassword(password: string): string {
  const salt = randomBytes(SALT_BYTES).toString("hex");
  const derived = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${HASH_PREFIX}:${salt}:${derived}`;
}

export function verifyLocalPasswordHash(password: string, encoded: string): boolean {
  const [prefix, salt, storedHash] = encoded.split(":");
  if (prefix !== HASH_PREFIX || !salt || !storedHash) {
    return false;
  }

  const expected = Buffer.from(storedHash, "hex");
  if (expected.length === 0) {
    return false;
  }

  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function setLocalUserPassword(
  userId: string,
  password: string
): Promise<void> {
  await writeCredentialHash(
    userId,
    hashLocalPassword(password),
    new Date().toISOString()
  );
}

export async function verifyLocalUserPassword(
  userId: string,
  password: string
): Promise<boolean> {
  const hash = await readCredentialHash(userId);
  return hash ? verifyLocalPasswordHash(password, hash) : false;
}
