import { XRAY_ALLOWED_STATUS_HOSTS } from "@/features/xray/utils/sources";

export type XRayUrlAvailability = "live" | "unavailable" | "unknown";

const CHECK_TIMEOUT_MS = 4_000;

function normalizedHost(url: URL): string {
  return url.hostname.replace(/^www\./, "").toLowerCase();
}

function isIpLiteral(host: string): boolean {
  return /^[\d.:]+$/.test(host);
}

/**
 * Availability probes are limited to known public X-Ray source hosts. This
 * prevents the route from being used as an internal-network fetch proxy.
 */
export function isXRayStatusUrlAllowed(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return false;
  }
  if (parsed.username || parsed.password) {
    return false;
  }

  const host = normalizedHost(parsed);
  if (isIpLiteral(host) || host === "localhost" || host.endsWith(".localhost")) {
    return false;
  }

  return (XRAY_ALLOWED_STATUS_HOSTS as readonly string[]).some(
    (allowed) => host === allowed || host.endsWith(`.${allowed}`)
  );
}

async function request(url: string, method: "HEAD" | "GET"): Promise<Response | null> {
  try {
    return await fetch(url, {
      method,
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
      headers: {
        "User-Agent": "DecemberOne-XRay/1.0",
      },
    });
  } catch {
    return null;
  }
}

export async function checkXRayUrlAvailability(
  url: string
): Promise<XRayUrlAvailability> {
  if (!isXRayStatusUrlAllowed(url)) {
    return "unknown";
  }

  const head = await request(url, "HEAD");
  if (head) {
    if (head.status === 404 || head.status === 410) {
      return "unavailable";
    }
    if (head.ok) {
      return "live";
    }
  }

  const get = await request(url, "GET");
  if (!get) {
    return "unknown";
  }
  if (get.status === 404 || get.status === 410) {
    return "unavailable";
  }
  if (get.ok) {
    return "live";
  }
  return "unknown";
}

export async function checkXRayUrlsAvailability(
  urls: string[],
  concurrency = 5
): Promise<Record<string, XRayUrlAvailability>> {
  const unique = [...new Set(urls.filter(isXRayStatusUrlAllowed))].slice(0, 20);
  const result: Record<string, XRayUrlAvailability> = {};

  for (let index = 0; index < unique.length; index += concurrency) {
    const batch = unique.slice(index, index + concurrency);
    const checked = await Promise.all(
      batch.map(
        async (url) =>
          [url, await checkXRayUrlAvailability(url)] as const
      )
    );
    for (const [url, status] of checked) {
      result[url] = status;
    }
  }

  return result;
}
