import type { UserRole } from "@/db/schema";

/**
 * Client-safe post-authentication destination resolver.
 * Never knows or exposes the private admin path: admin users sign in through
 * the normal site (landing on /profile) and enter the admin panel via their
 * private bookmark.
 */
export function getDefaultHomePathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/profile";
    case "traveler":
      return "/traveler";
    case "customer":
      return "/customer";
  }
}

function matchesRolePrefix(role: UserRole, nextPath: string): boolean {
  const prefix =
    role === "admin"
      ? "/profile"
      : role === "traveler"
        ? "/traveler"
        : "/customer";
  return (
    nextPath === prefix ||
    nextPath.startsWith(`${prefix}/`) ||
    nextPath.startsWith(`${prefix}?`)
  );
}

/**
 * Resolves a caller-provided post-auth destination safely, ensuring only
 * relative in-app paths matching the active user's allowed prefix are honored.
 */
export function resolveSafeNextPath(
  role: UserRole,
  nextPath?: string | null
): string {
  if (
    nextPath &&
    nextPath.startsWith("/") &&
    !nextPath.startsWith("//") &&
    !nextPath.includes("\\") &&
    matchesRolePrefix(role, nextPath)
  ) {
    return nextPath;
  }
  return getDefaultHomePathForRole(role);
}

export function normalizeCountryCodeQuery(raw?: string | null): string {
  const cleaned = raw?.trim().toUpperCase() ?? "";
  return /^[A-Z]{2}$/.test(cleaned) ? cleaned : "";
}

export function buildCustomerApplyPath(
  fromCode?: string | null,
  toCode?: string | null
): string {
  const from = normalizeCountryCodeQuery(fromCode);
  const to = normalizeCountryCodeQuery(toCode);
  if (!from && !to) return "/customer/apply";

  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return `/customer/apply?${params.toString()}`;
}
