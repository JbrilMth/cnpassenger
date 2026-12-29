import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/db";
import { profiles, type Profile, type UserRole } from "@/db/schema";
import { getAuth, isNeonAuthConfigured } from "@/lib/auth/server";
import { jsonError } from "@/lib/http/responses";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
}

export interface AuthContext {
  user: SessionUser;
  profile: Profile | null;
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

function extractNeonAuthCookieHeader(cookieHeader: string): string {
  if (!cookieHeader) return "";
  return cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter((part) => {
      const eqIdx = part.indexOf("=");
      if (eqIdx <= 0) return false;
      const name = part.slice(0, eqIdx).trim();
      return (
        name.startsWith("__Secure-neon-auth") || name.startsWith("neon-auth")
      );
    })
    .join("; ");
}

async function fetchSessionReadOnly(): Promise<SessionUser | null> {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  if (!baseUrl) return null;

  const headerStore = await headers();
  const rawCookieHeader = headerStore.get("cookie") ?? "";
  const authCookies = extractNeonAuthCookieHeader(rawCookieHeader);
  if (!authCookies) return null;

  const targetUrl = `${baseUrl.replace(/\/$/, "")}/get-session`;
  const origin =
    headerStore.get("origin") ||
    headerStore.get("referer")?.split("/").slice(0, 3).join("/") ||
    "";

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
      };
    } | null;
    if (!payload?.user?.id || !payload.user.email) return null;
    return {
      id: payload.user.id,
      email: payload.user.email,
      name: payload.user.name ?? "",
      emailVerified: Boolean(payload.user.emailVerified),
    };
  } catch {
    return null;
  }
}

export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "traveler":
      return "/traveler";
    case "customer":
      return "/customer";
  }
}

export async function getAuthContext(): Promise<AuthContext | null> {
  await connection();

  if (!isNeonAuthConfigured()) {
    return null;
  }

  let user: SessionUser | null = null;
  try {
    const { data: session, error } = await getAuth().getSession();
    if (!error && session?.user) {
      user = {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        emailVerified: Boolean(session.user.emailVerified),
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

  if (!user) {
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
    return { workspaceHref: "/admin", workspaceLabel: "Admin panel" };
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
}): Promise<{ user: SessionUser; profile: Profile }> {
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

type ApiAuthResult =
  | { ok: true; user: SessionUser; profile: Profile | null }
  | { ok: false; response: ReturnType<typeof jsonError> };

export async function requireApiAuth(): Promise<ApiAuthResult> {
  if (!isNeonAuthConfigured()) {
    return {
      ok: false,
      response: jsonError("Authentication service is not configured.", 503),
    };
  }

  const ctx = await getAuthContext();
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
  roles: UserRole[]
): Promise<ApiRoleResult> {
  const authResult = await requireApiAuth();
  if (!authResult.ok) {
    return authResult;
  }

  if (!authResult.profile) {
    return {
      ok: false,
      response: jsonError("Complete account onboarding first.", 403),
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
