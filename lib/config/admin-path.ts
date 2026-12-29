import crypto from "node:crypto";

/**
 * Server-only configuration and validation for the private admin entrance.
 * Never import this module from client components or expose its value to public routes.
 */

const ADMIN_SEGMENT_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{15,127}$/;

const RESERVED_ROOT_SEGMENTS = new Set([
  "admin",
  "api",
  "apply",
  "auth",
  "currency-exchange",
  "customer",
  "favicon.ico",
  "for-travelers",
  "fr",
  "images",
  "onboarding",
  "privacy",
  "profile",
  "robots.txt",
  "send-an-item",
  "sitemap.xml",
  "traveler",
  "_next",
  "_not-found",
]);

const PLACEHOLDER_TOKENS = [
  "replace",
  "placeholder",
  "changeme",
  "change-me",
  "change_me",
  "example",
  "your-",
  "your_",
  "secret-here",
  "todo",
  "default",
  "admin-segment",
  "admin_segment",
];

export function isValidAdminPathSegment(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (trimmed !== raw) return false;
  if (!ADMIN_SEGMENT_PATTERN.test(trimmed)) return false;

  const lower = trimmed.toLowerCase();
  if (RESERVED_ROOT_SEGMENTS.has(lower)) return false;
  if (lower.startsWith("_")) return false;

  for (const token of PLACEHOLDER_TOKENS) {
    if (lower.includes(token)) return false;
  }

  // Require reasonable character diversity so trivial strings like cn0000... are rejected
  const distinctChars = new Set(lower.split("")).size;
  if (distinctChars < 6) return false;

  return true;
}

export function getAdminPathSegment(
  env: Record<string, string | undefined> = process.env
): string | null {
  const raw = env.ADMIN_PATH_SEGMENT?.trim();
  if (!raw || !isValidAdminPathSegment(raw)) {
    return null;
  }
  return raw;
}

export function getAdminBasePath(
  env: Record<string, string | undefined> = process.env
): string | null {
  const segment = getAdminPathSegment(env);
  return segment ? `/${segment}` : null;
}

export function matchesConfiguredAdminSegment(
  candidate: string | null | undefined,
  env: Record<string, string | undefined> = process.env
): boolean {
  const configured = getAdminPathSegment(env);
  if (!configured || !candidate) return false;

  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(configured, "utf8");
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}
