import type { XRaySearchSource } from "@/features/xray/utils/sources";

const GITHUB_RESERVED = new Set([
  "about",
  "account",
  "apps",
  "blog",
  "codespaces",
  "collections",
  "contact",
  "copilot",
  "customer-stories",
  "dashboard",
  "enterprise",
  "events",
  "explore",
  "features",
  "gist",
  "issues",
  "join",
  "login",
  "marketplace",
  "new",
  "notifications",
  "orgs",
  "organizations",
  "pricing",
  "pulls",
  "search",
  "security",
  "settings",
  "sponsors",
  "topics",
  "trending",
]);

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function pathSegments(pathname: string): string[] {
  return pathname.split("/").filter(Boolean);
}

function isGithubUserProfile(url: URL): boolean {
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host !== "github.com") {
    return false;
  }

  const segments = pathSegments(url.pathname);
  if (segments.length !== 1) {
    return false;
  }

  const username = segments[0].toLowerCase();
  return !GITHUB_RESERVED.has(username) && !username.includes(".");
}

function isGithubOrgPage(url: URL): boolean {
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host !== "github.com") {
    return false;
  }
  const segments = pathSegments(url.pathname);
  return segments[0]?.toLowerCase() === "orgs" && segments.length >= 2;
}

function pathMatches(pathname: string, needles: string[]): boolean {
  const path = pathname.toLowerCase();
  return needles.some((needle) => path.includes(needle.toLowerCase()));
}

export function isAllowedXRayResultUrl(
  url: string,
  source: XRaySearchSource
): boolean {
  const parsed = parseUrl(url);
  if (!parsed) {
    return false;
  }

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  const path = parsed.pathname;

  if (source.site) {
    const expectedHost = source.site.split("/")[0].toLowerCase();
    if (host !== expectedHost && !host.endsWith(`.${expectedHost}`)) {
      return false;
    }
  }

  if (source.rejectHosts?.some((item) => host === item.toLowerCase())) {
    return false;
  }

  if (source.rejectPathIncludes && pathMatches(path, source.rejectPathIncludes)) {
    return false;
  }

  switch (source.urlRule) {
    case "github-user":
      return isGithubUserProfile(parsed);
    case "github-org":
      return isGithubOrgPage(parsed);
    case "linkedin-in":
      return path.toLowerCase().startsWith("/in/");
    case "linkedin-company":
      return path.toLowerCase().startsWith("/company/");
    default:
      break;
  }

  if (
    source.keepPathIncludes?.length &&
    pathMatches(path, source.keepPathIncludes)
  ) {
    return true;
  }

  return true;
}

export function inferXRaySocialKind(
  url: string
): "profile" | "post" | "comment" | "discussion" | "page" {
  const parsed = parseUrl(url);
  if (!parsed) {
    return "page";
  }

  const path = parsed.pathname.toLowerCase();
  if (
    path.includes("/posts/") ||
    path.includes("/permalink") ||
    path.includes("/p/") ||
    path.includes("/reel/") ||
    path.includes("/status/")
  ) {
    return "post";
  }
  if (path.includes("/comment") || path.includes("/replies")) {
    return "comment";
  }
  if (path.includes("/groups/") || path.includes("/discussions")) {
    return "discussion";
  }
  const segments = pathSegments(path);
  if (segments.length <= 1) {
    return "profile";
  }
  return "page";
}
