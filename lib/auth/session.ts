import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/db";
import { profiles, type Profile, type UserRole } from "@/db/schema";
import { getAuth, isNeonAuthConfigured } from "@/lib/auth/server";
import {
  getAdminBasePath,
  matchesConfiguredAdminSegment,
} from "@/lib/config/admin-path";
import { jsonError } from "@/lib/http/responses";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  banned?: boolean;
}

export interface AuthContext {
  user: SessionUser;
  profile: Profile | null;
}

export interface ActiveAuthContext {
  user: SessionUser;
  profile: Profile;
}

export function isCookieMutationError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  return message.includes("Cookies can only be modified");
}

function extractNeonAuthCookieHeader(
  cookieHeader: string,
  options?: { sessionTokenOnly?: boolean }
): string {
  if (!cookieHeader) return "";
  return cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter((part) => {
      const eqIdx = part.indexOf("=");
      if (eqIdx <= 0) return false;
      const name = part.slice(0, eqIdx).trim();
      const isNeonCookie =
        name.startsWith("__Secure-neon-auth") || name.startsWith("neon-auth");
      if (!isNeonCookie) return false;
      if (options?.sessionTokenOnly) {
        return name.includes("session_token");
      }
      return true;
    })
    .join("; ");
}

/**
 * Verifies a Neon Auth session directly against the upstream /get-session endpoint.
 * When `sessionTokenOnly` is true, excludes the 5-minute `.session_data` cookie cache
 * so session revocation or upstream bans take effect immediately on the next request.
 */
export async function fetchSessionFromCookieHeader(
  rawCookieHeader: string,
  origin = "",
  options?: { sessionTokenOnly?: boolean }
): Promise<SessionUser | null> {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  if (!baseUrl) return null;

  const authCookies = extractNeonAuthCookieHeader(rawCookieHeader, options);
  if (!authCookies) return null;

  const targetUrl = `${baseUrl.replace(/\/$/, "")}/get-session`;

  try {
    const res = await fetch(targetUrl, {
      method: "GET",
      headers: {
        Cookie: authCookies,
        ...(origin ? { Origin: origin } : {}),
        "x-neon-auth-proxy": "nextjs",
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const payload = (await res.json().catch(() => null)) as {
      user?: {
        id?: string;
        email?: string;
        name?: string;
        emailVerified?: boolean;
        banned?: boolean | null;
      };
    } | null;
    if (!payload?.user?.id || !payload.user.email) return null;
    return {
      id: payload.user.id,
      email: payload.user.email,
      name: payload.user.name ?? "",
      emailVerified: Boolean(payload.user.emailVerified),
      banned: Boolean(payload.user.banned),
    };
  } catch {
    return null;
  }
}

async function fetchSessionReadOnly(options?: {
  sessionTokenOnly?: boolean;
}): Promise<SessionUser | null> {
  const headerStore = await headers();
  const rawCookieHeader = headerStore.get("cookie") ?? "";
  const origin =
    headerStore.get("origin") ||
    headerStore.get("referer")?.split("/").slice(0, 3).join("/") ||
    "";

  return fetchSessionFromCookieHeader(rawCookieHeader, origin, options);
}

/**
 * Centralized predicate verifying an authenticated context is an active,
 * email-verified, non-banned administrator according to the trusted server-side
 * Postgres profile record.
 */
export function isActiveAdminContext(
  ctx: AuthContext | null
): ctx is ActiveAuthContext {
  if (!ctx || !ctx.profile) return false;
  if (!ctx.user.emailVerified) return false;
  if (ctx.user.banned) return false;
  return ctx.profile.role === "admin" && ctx.profile.status === "active";
}

/**
 * Used by proxy.ts to gate the private admin URL before any page shell streams.
 * Always verifies the upstream session token live and checks the trusted Postgres
 * `profiles` table so suspensions, demotions, and revocations take effect immediately.
 */
export async function verifyActiveAdminFromCookieHeader(
  rawCookieHeader: string,
  origin = ""
): Promise<boolean> {
  if (!isNeonAuthConfigured()) return false;
  if (!getAdminBasePath()) return false;

  const user = await fetchSessionFromCookieHeader(rawCookieHeader, origin, {
    sessionTokenOnly: true,
  });
  if (!user || !user.emailVerified || user.banned) {
    return false;
  }

  try {
    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.authUserId, user.id))
      .limit(1);

    return isActiveAdminContext({ user, profile: profile ?? null });
  } catch {
    return false;
  }
}

export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      // Never disclose or redirect to the private admin URL from shared/public routes.
      return "/profile";
    case "traveler":
      return "/traveler";
    case "customer":
      return "/customer";
  }
}

export async function getAuthContext(options?: {
  freshSession?: boolean;
}): Promise<AuthContext | null> {
  await connection();

  if (!isNeonAuthConfigured()) {
    return null;
  }

  let user: SessionUser | null = null;

  if (options?.freshSession) {
    // Prefer direct live upstream verification using only the session_token cookie
    // (bypassing the 5-minute session_data cache) when request headers are available.
    let readViaHeaders = false;
    try {
      const headerStore = await headers();
      if (headerStore && typeof headerStore.get === "function") {
        const rawCookieHeader = headerStore.get("cookie") ?? "";
        const origin =
          headerStore.get("origin") ||
          headerStore.get("referer")?.split("/").slice(0, 3).join("/") ||
          "";
        readViaHeaders = true;
        user = await fetchSessionFromCookieHeader(rawCookieHeader, origin, {
          sessionTokenOnly: true,
        });
      }
    } catch {
      readViaHeaders = false;
    }

    if (!readViaHeaders) {
      const { data: session, error } = await getAuth().getSession();
      if (!error && session?.user) {
        const rawUser = session.user as SessionUser & { banned?: boolean | null };
        user = {
          id: rawUser.id,
          email: rawUser.email,
          name: rawUser.name,
          emailVerified: Boolean(rawUser.emailVerified),
          banned: Boolean(rawUser.banned),
        };
      }
    }
  } else {
    try {
      const { data: session, error } = await getAuth().getSession();
      if (!error && session?.user) {
        const rawUser = session.user as SessionUser & { banned?: boolean | null };
        user = {
          id: rawUser.id,
          email: rawUser.email,
          name: rawUser.name,
          emailVerified: Boolean(rawUser.emailVerified),
          banned: Boolean(rawUser.banned),
        };
      }
    } catch (err) {
      // Public routes do not run auth middleware; if an expired session cache causes
      // @neon/auth to attempt a Set-Cookie refresh inside a Server Component, fall
      // back to a read-only /get-session lookup rather than crashing rendering.
      if (isCookieMutationError(err)) {
        user = await fetchSessionReadOnly();
      } else {
        throw err;
      }
    }
  }

  if (!user || user.banned) {
    return null;
  }

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.authUserId, user.id))
    .limit(1);

  return {
    user,
    profile: profile ?? null,
  };
}

/**
 * Public header & footer account action state.
 * Never displays "Admin panel" or exposes any admin route in public navigation.
 */
export function getPublicHeaderStateFromContext(ctx: AuthContext | null): {
  workspaceHref: string | null;
  workspaceLabel: string | null;
} {
  if (!ctx) {
    return { workspaceHref: null, workspaceLabel: null };
  }
  if (!ctx.profile) {
    return { workspaceHref: "/onboarding", workspaceLabel: "My account" };
  }
  if (ctx.profile.status !== "active") {
    return { workspaceHref: null, workspaceLabel: null };
  }
  if (ctx.profile.role === "admin") {
    return { workspaceHref: "/profile", workspaceLabel: "My account" };
  }
  return {
    workspaceHref: getHomePathForRole(ctx.profile.role),
    workspaceLabel: "My account",
  };
}

export async function requireAuthenticatedContext(
  nextPath?: string
): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    const query = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/auth/sign-in${query}`);
  }
  return ctx;
}

export async function requireActiveProfile(options?: {
  roles?: UserRole[];
  nextPath?: string;
}): Promise<ActiveAuthContext> {
  const ctx = await requireAuthenticatedContext(options?.nextPath);

  if (!ctx.profile) {
    const params = new URLSearchParams();
    if (options?.roles?.length === 1 && options.roles[0] !== "admin") {
      params.set("role", options.roles[0]);
    }
    if (options?.nextPath) {
      params.set("next", options.nextPath);
    }
    const qs = params.toString();
    redirect(`/onboarding${qs ? `?${qs}` : ""}`);
  }

  if (ctx.profile.status !== "active") {
    redirect("/auth/sign-in?error=deactivated");
  }

  if (options?.roles && !options.roles.includes(ctx.profile.role)) {
    redirect(getHomePathForRole(ctx.profile.role));
  }

  return { user: ctx.user, profile: ctx.profile };
}

/**
 * Centralized server-side authorization gate for ALL private admin pages.
 * - Returns ordinary 404 (notFound) if ADMIN_PATH_SEGMENT is missing/invalid.
 * - Returns ordinary 404 if the URL segment does not match ADMIN_PATH_SEGMENT.
 * - Returns ordinary 404 for guests, customers, travelers, unverified users,
 *   suspended/deactivated accounts, or demoted former admins.
 * - Never redirects to /auth/sign-in or discloses the private entrance.
 */
export async function requireAdminPage(portalSegment: string): Promise<{
  user: SessionUser;
  profile: Profile;
  adminBasePath: string;
}> {
  await connection();

  const adminBasePath = getAdminBasePath();
  if (!adminBasePath || !matchesConfiguredAdminSegment(portalSegment)) {
    notFound();
  }

  const ctx = await getAuthContext({ freshSession: true });
  if (!isActiveAdminContext(ctx)) {
    notFound();
  }

  return {
    user: ctx.user,
    profile: ctx.profile,
    adminBasePath,
  };
}

type ApiAuthResult =
  | { ok: true; user: SessionUser; profile: Profile | null }
  | { ok: false; response: ReturnType<typeof jsonError> };

export async function requireApiAuth(options?: {
  freshSession?: boolean;
}): Promise<ApiAuthResult> {
  if (!isNeonAuthConfigured()) {
    return {
      ok: false,
      response: jsonError("Authentication service is temporarily unavailable.", 503),
    };
  }

  const ctx = await getAuthContext({ freshSession: options?.freshSession });
  if (!ctx) {
    return {
      ok: false,
      response: jsonError("Authentication required.", 401),
    };
  }

  if (ctx.profile && ctx.profile.status !== "active") {
    return {
      ok: false,
      response: jsonError(
        "Your account has been deactivated. Contact CNPassengers support.",
        403
      ),
    };
  }

  return { ok: true, user: ctx.user, profile: ctx.profile };
}

type ApiRoleResult =
  | { ok: true; user: SessionUser; profile: Profile }
  | { ok: false; response: ReturnType<typeof jsonError> };

export async function requireApiRole(
  roles: UserRole[],
  options?: { freshSession?: boolean }
): Promise<ApiRoleResult> {
  const authResult = await requireApiAuth(options);
  if (!authResult.ok) {
    return authResult;
  }

  if (!authResult.profile) {
    return {
      ok: false,
      response: jsonError("Complete account onboarding first.", 403),
    };
  }

  if (authResult.profile.status !== "active") {
    return {
      ok: false,
      response: jsonError(
        "Your account has been deactivated. Contact CNPassengers support.",
        403
      ),
    };
  }

  if (!roles.includes(authResult.profile.role)) {
    return {
      ok: false,
      response: jsonError("You do not have permission for this resource.", 403),
    };
  }

  return {
    ok: true,
    user: authResult.user,
    profile: authResult.profile,
  };
}

type AdminApiResult =
  | { ok: true; user: SessionUser; profile: Profile; adminBasePath: string }
  | { ok: false; response: ReturnType<typeof jsonError> };

/**
 * Centralized server-side authorization gate for ALL admin API handlers.
 * Keeps the admin API unavailable (404) when ADMIN_PATH_SEGMENT is missing or invalid,
 * and verifies live session + active, email-verified Postgres admin profile on every request.
 */
export async function requireAdminApi(): Promise<AdminApiResult> {
  const adminBasePath = getAdminBasePath();
  if (!adminBasePath) {
    return {
      ok: false,
      response: jsonError("Not found.", 404),
    };
  }

  const authResult = await requireApiRole(["admin"], { freshSession: true });
  if (!authResult.ok) {
    return authResult;
  }

  if (!isActiveAdminContext(authResult)) {
    return {
      ok: false,
      response: jsonError("You do not have permission for this resource.", 403),
    };
  }

  return {
    ok: true,
    user: authResult.user,
    profile: authResult.profile,
    adminBasePath,
  };
}
