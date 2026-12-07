const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

interface RateLimitEntry {
  failures: number[];
  blockedUntil: number;
}

interface RateLimitStore {
  entries: Map<string, RateLimitEntry>;
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __decemberOneLoginRateLimit?: RateLimitStore;
};

const store: RateLimitStore =
  globalForRateLimit.__decemberOneLoginRateLimit ??
  {
    entries: new Map<string, RateLimitEntry>(),
  };

globalForRateLimit.__decemberOneLoginRateLimit = store;

function pruneFailures(entry: RateLimitEntry, now: number): void {
  entry.failures = entry.failures.filter((timestamp) => now - timestamp < WINDOW_MS);
}

function readEntry(key: string): RateLimitEntry {
  const existing = store.entries.get(key) ?? { failures: [], blockedUntil: 0 };
  pruneFailures(existing, Date.now());
  store.entries.set(key, existing);
  return existing;
}

export interface LoginRateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function checkLoginRateLimit(key: string): LoginRateLimitResult {
  const entry = readEntry(key);
  const now = Date.now();

  if (entry.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.blockedUntil - now) / 1000),
    };
  }

  if (entry.blockedUntil > 0 && entry.blockedUntil <= now) {
    entry.failures = [];
    entry.blockedUntil = 0;
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(key: string): LoginRateLimitResult {
  const entry = readEntry(key);
  const now = Date.now();

  entry.failures.push(now);
  pruneFailures(entry, now);

  if (entry.failures.length >= MAX_FAILURES) {
    entry.blockedUntil = now + LOCKOUT_MS;
    entry.failures = [];
    return { allowed: false, retryAfterSeconds: Math.ceil(LOCKOUT_MS / 1000) };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function clearLoginFailures(key: string): void {
  store.entries.delete(key);
}

export function buildLoginRateLimitKey(request: Request, email: string): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown-ip";
  return `${ip}:${email.trim().toLowerCase()}`;
}
