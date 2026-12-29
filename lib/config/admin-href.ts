/**
 * Pure, client-safe helpers for constructing links inside the authorized admin UI.
 * Never reads process.env or hardcodes any admin segment.
 */

export function buildAdminHref(adminBasePath: string, subpath = ""): string {
  const normalizedBase = adminBasePath.endsWith("/")
    ? adminBasePath.slice(0, -1)
    : adminBasePath;

  if (!subpath || subpath === "/") {
    return normalizedBase;
  }

  if (subpath.startsWith("?")) {
    return `${normalizedBase}${subpath}`;
  }

  const normalizedSub = subpath.startsWith("/") ? subpath : `/${subpath}`;
  return `${normalizedBase}${normalizedSub}`;
}

export function sanitizeAdminReturnTo(
  rawReturnTo: string | undefined,
  adminBasePath: string,
  fallbackSubpath: string
): string {
  const fallback = buildAdminHref(adminBasePath, fallbackSubpath);
  if (!rawReturnTo) return fallback;

  const trimmed = rawReturnTo.trim();
  if (!trimmed || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }

  const normalizedBase = adminBasePath.endsWith("/")
    ? adminBasePath.slice(0, -1)
    : adminBasePath;

  if (
    trimmed === normalizedBase ||
    trimmed.startsWith(`${normalizedBase}/`) ||
    trimmed.startsWith(`${normalizedBase}?`)
  ) {
    return trimmed;
  }

  return fallback;
}
