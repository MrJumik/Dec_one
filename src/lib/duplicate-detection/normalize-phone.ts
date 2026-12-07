export const MIN_PHONE_LENGTH = 6;

/** Strip to digits and canonicalize Ukrainian numbers for comparison/storage. */
export function canonicalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) {
    return "";
  }

  if (digits.length === 10 && digits.startsWith("0")) {
    return `380${digits.slice(1)}`;
  }

  if (digits.length === 9) {
    return `380${digits}`;
  }

  return digits;
}

/** @deprecated Use canonicalizePhone — kept for backward compatibility. */
export function normalizePhone(phone: string): string {
  return canonicalizePhone(phone);
}

export function normalizePhoneForStorage(phone: string): string {
  const canonical = canonicalizePhone(phone);
  return canonical || phone.trim();
}

export function phonesMatch(left: string, right: string): boolean {
  const a = canonicalizePhone(left);
  const b = canonicalizePhone(right);
  if (!a || !b) {
    return false;
  }
  return a === b;
}

export function isPhoneSearchable(phone: string): boolean {
  return canonicalizePhone(phone).length >= MIN_PHONE_LENGTH;
}
