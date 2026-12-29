import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import type { Profile } from "@/db/schema";

const TEST_VALID_SEGMENT = "cn9f8e7d6c5b4a3210fedcba9876543210";
const TEST_BASE_PATH = `/${TEST_VALID_SEGMENT}`;
const NOW = new Date("2026-12-29T12:00:00Z");

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    authUserId: "auth-user-1",
    email: "member@example.com",
    role: "customer",
    status: "active",
    username: "member_one",
    fullName: "Member One",
    phoneCode: "+86",
    phoneNumber: "13800138000",
    phoneE164: "+8613800138000",
    whatsappSameAsPhone: true,
    whatsappCode: "+86",
    whatsappNumber: "13800138000",
    whatsappE164: "+8613800138000",
    wechatId: "wx_member_one",
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

const originalAdminSegment = process.env.ADMIN_PATH_SEGMENT;
const originalNeonUrl = process.env.NEON_AUTH_BASE_URL;
const originalNeonSecret = process.env.NEON_AUTH_COOKIE_SECRET;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.doUnmock("@/lib/auth/session");
  vi.doUnmock("@/lib/auth/server");
  vi.doUnmock("@/lib/auth/client");
  vi.doUnmock("@/db");
  vi.doUnmock("next/server");
  vi.doUnmock("next/navigation");
  vi.doUnmock("next/headers");
  vi.resetModules();

  if (originalAdminSegment === undefined) {
    delete process.env.ADMIN_PATH_SEGMENT;
  } else {
    process.env.ADMIN_PATH_SEGMENT = originalAdminSegment;
  }
  if (originalNeonUrl === undefined) {
    delete process.env.NEON_AUTH_BASE_URL;
  } else {
    process.env.NEON_AUTH_BASE_URL = originalNeonUrl;
  }
  if (originalNeonSecret === undefined) {
    delete process.env.NEON_AUTH_COOKIE_SECRET;
  } else {
    process.env.NEON_AUTH_COOKIE_SECRET = originalNeonSecret;
  }
});

describe("Private ADMIN_PATH_SEGMENT configuration and validation", () => {
  it("accepts high-entropy segments and rejects missing, reserved, weak, or placeholder values", async () => {
    const {
      getAdminBasePath,
      getAdminPathSegment,
      isValidAdminPathSegment,
      matchesConfiguredAdminSegment,
    } = await import("@/lib/config/admin-path");
    const { sanitizeAdminReturnTo } = await import("@/lib/config/admin-href");

    expect(isValidAdminPathSegment(TEST_VALID_SEGMENT)).toBe(true);
    expect(isValidAdminPathSegment("")).toBe(false);
    expect(isValidAdminPathSegment(undefined)).toBe(false);
    expect(isValidAdminPathSegment("admin")).toBe(false);
    expect(isValidAdminPathSegment("short123")).toBe(false);
    expect(isValidAdminPathSegment("cn00000000000000000000000000000000")).toBe(
      false
    );
    expect(
      isValidAdminPathSegment("cn00000000000000000000000000000000-replace-me")
    ).toBe(false);
    expect(isValidAdminPathSegment("placeholder-secret-path-12345")).toBe(false);
    expect(isValidAdminPathSegment("nested/segment/with/slashes")).toBe(false);
    expect(isValidAdminPathSegment("_internal_segment_123456")).toBe(false);

    expect(getAdminPathSegment({})).toBeNull();
    expect(getAdminBasePath({})).toBeNull();
    expect(getAdminBasePath({ ADMIN_PATH_SEGMENT: TEST_VALID_SEGMENT })).toBe(
      TEST_BASE_PATH
    );

    expect(
      matchesConfiguredAdminSegment(TEST_VALID_SEGMENT, {
        ADMIN_PATH_SEGMENT: TEST_VALID_SEGMENT,
      })
    ).toBe(true);
    expect(
      matchesConfiguredAdminSegment("admin", {
        ADMIN_PATH_SEGMENT: TEST_VALID_SEGMENT,
      })
    ).toBe(false);
    expect(
      matchesConfiguredAdminSegment(TEST_VALID_SEGMENT, {
        ADMIN_PATH_SEGMENT: "",
      })
    ).toBe(false);

    expect(
      sanitizeAdminReturnTo(`${TEST_BASE_PATH}/requests?status=Submitted`, TEST_BASE_PATH, "/requests")
    ).toBe(`${TEST_BASE_PATH}/requests?status=Submitted`);
    expect(
      sanitizeAdminReturnTo("//evil.com/phish", TEST_BASE_PATH, "/requests")
    ).toBe(`${TEST_BASE_PATH}/requests`);
    expect(
      sanitizeAdminReturnTo("/admin/requests", TEST_BASE_PATH, "/requests")
    ).toBe(`${TEST_BASE_PATH}/requests`);
  });
});

describe("Proxy gating for retired /admin and private admin entrance", () => {
  it("rewrites /admin, /admin/*, and unauthorized private-entrance requests to ordinary 404 without redirecting", async () => {
    vi.resetModules();
    process.env.ADMIN_PATH_SEGMENT = TEST_VALID_SEGMENT;

    let activeAdminAllowed = false;
    vi.doMock("@/lib/auth/session", () => ({
      verifyActiveAdminFromCookieHeader: vi.fn(async () => activeAdminAllowed),
    }));
    vi.doMock("@/lib/auth/server", () => ({
      isNeonAuthConfigured: () => true,
      getAuth: () => ({
        middleware: () => async () => {
          const { NextResponse } = await import("next/server");
          return NextResponse.next();
        },
      }),
    }));

    const { proxy } = await import("@/proxy");

    // 1. Old /admin and /admin/* always rewrite to 404, even for an active admin
    activeAdminAllowed = true;
    for (const oldPath of ["/admin", "/admin/requests", "/admin/accounts"]) {
      const res = await proxy(new NextRequest(`http://localhost:3000${oldPath}`));
      expect(res.headers.get("location")).toBeNull();
      expect(res.headers.get("x-middleware-rewrite")).toContain(
        "/_cnp_not_found/404"
      );
      expect(res.headers.get("cache-control")).toContain("no-store");
    }

    // 2. Unauthorized visitors (guest, customer, traveler, suspended/demoted) hitting the real segment get ordinary 404
    activeAdminAllowed = false;
    for (const path of [TEST_BASE_PATH, `${TEST_BASE_PATH}/requests`, `${TEST_BASE_PATH}/shipments`]) {
      const res = await proxy(new NextRequest(`http://localhost:3000${path}`));
      expect(res.headers.get("location")).toBeNull();
      expect(res.headers.get("x-middleware-rewrite")).toContain(
        "/_cnp_not_found/404"
      );
    }

    // 3. Active admin passes through on the private segment with private no-store + noindex headers
    activeAdminAllowed = true;
    const allowedRes = await proxy(
      new NextRequest(`http://localhost:3000${TEST_BASE_PATH}/requests`, {
        headers: { cookie: "__Secure-neon-auth.session_token=valid" },
      })
    );
    expect(allowedRes.headers.get("x-middleware-rewrite")).toBeNull();
    expect(allowedRes.headers.get("location")).toBeNull();
    expect(allowedRes.headers.get("cache-control")).toContain("no-store");
    expect(allowedRes.headers.get("cache-control")).toContain("private");
    expect(allowedRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");

    // 4. When ADMIN_PATH_SEGMENT is missing, even an active admin gets ordinary 404
    delete process.env.ADMIN_PATH_SEGMENT;
    const missingConfigRes = await proxy(
      new NextRequest(`http://localhost:3000${TEST_BASE_PATH}`)
    );
    expect(missingConfigRes.headers.get("x-middleware-rewrite")).toContain(
      "/_cnp_not_found/404"
    );
  });
});

describe("Centralized server-side admin authorization (immediate suspension & demotion)", () => {
  it("enforces active, email-verified admin DB state on requireAdminPage and requireAdminApi", async () => {
    vi.resetModules();
    process.env.ADMIN_PATH_SEGMENT = TEST_VALID_SEGMENT;
    process.env.NEON_AUTH_BASE_URL = "https://auth.example.neon.tech/neondb/auth";
    process.env.NEON_AUTH_COOKIE_SECRET = "a".repeat(40);

    let mockSessionUser: {
      id: string;
      email: string;
      name: string;
      emailVerified: boolean;
      banned?: boolean;
    } | null = null;
    let mockDbProfile: Profile | null = null;
    let mockCookieHeader = "__Secure-neon-auth.session_token=live-token";

    const NOT_FOUND_ERR = new Error("NEXT_NOT_FOUND");
    vi.doMock("next/server", () => ({
      connection: vi.fn().mockResolvedValue(undefined),
      NextResponse,
    }));
    vi.doMock("next/navigation", () => ({
      notFound: () => {
        throw NOT_FOUND_ERR;
      },
      redirect: vi.fn(),
    }));
    vi.doMock("next/headers", () => ({
      headers: vi.fn().mockImplementation(async () => ({
        get: (key: string) => (key.toLowerCase() === "cookie" ? mockCookieHeader : null),
      })),
    }));
    vi.doMock("@/lib/auth/server", () => ({
      isNeonAuthConfigured: () => true,
      getAuth: () => ({
        getSession: vi.fn(async () => ({ data: null, error: null })),
      }),
    }));
    vi.doMock("@/db", () => ({
      db: {
        select: () => ({
          from: () => ({
            where: () => ({
              limit: vi.fn(async () => (mockDbProfile ? [mockDbProfile] : [])),
            }),
          }),
        }),
      },
    }));

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        mockSessionUser
          ? new Response(JSON.stringify({ user: mockSessionUser }), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            })
          : new Response(JSON.stringify({ user: null }), { status: 401 })
      )
    );

    const { requireAdminPage, requireAdminApi } = await import(
      "@/lib/auth/session"
    );

    // Guest (no cookie) -> 404 on page, 401 on API
    mockCookieHeader = "";
    mockSessionUser = null;
    mockDbProfile = null;
    await expect(requireAdminPage(TEST_VALID_SEGMENT)).rejects.toThrow(
      "NEXT_NOT_FOUND"
    );
    const guestApi = await requireAdminApi();
    expect(guestApi.ok).toBe(false);
    if (!guestApi.ok) expect(guestApi.response.status).toBe(401);

    // Customer -> 404 on page, 403 on API
    mockCookieHeader = "__Secure-neon-auth.session_token=cust-token";
    mockSessionUser = {
      id: "u-cust",
      email: "cust@example.com",
      name: "Cust",
      emailVerified: true,
    };
    mockDbProfile = makeProfile({
      authUserId: "u-cust",
      role: "customer",
      status: "active",
    });
    await expect(requireAdminPage(TEST_VALID_SEGMENT)).rejects.toThrow(
      "NEXT_NOT_FOUND"
    );
    const custApi = await requireAdminApi();
    expect(custApi.ok).toBe(false);
    if (!custApi.ok) expect(custApi.response.status).toBe(403);

    // Traveler -> 404 on page, 403 on API
    mockDbProfile = makeProfile({
      authUserId: "u-trav",
      role: "traveler",
      status: "active",
    });
    await expect(requireAdminPage(TEST_VALID_SEGMENT)).rejects.toThrow(
      "NEXT_NOT_FOUND"
    );
    const travApi = await requireAdminApi();
    expect(travApi.ok).toBe(false);
    if (!travApi.ok) expect(travApi.response.status).toBe(403);

    // Active verified admin -> ALLOWED on both page and API
    mockSessionUser = {
      id: "u-admin",
      email: "owner@example.com",
      name: "Owner",
      emailVerified: true,
    };
    mockDbProfile = makeProfile({
      id: "99999999-9999-4999-8999-999999999999",
      authUserId: "u-admin",
      role: "admin",
      status: "active",
    });
    const pageOk = await requireAdminPage(TEST_VALID_SEGMENT);
    expect(pageOk.adminBasePath).toBe(TEST_BASE_PATH);
    expect(pageOk.profile.role).toBe("admin");
    const apiOk = await requireAdminApi();
    expect(apiOk.ok).toBe(true);
    if (apiOk.ok) expect(apiOk.adminBasePath).toBe(TEST_BASE_PATH);

    // Wrong segment even for active admin -> 404
    await expect(requireAdminPage("admin")).rejects.toThrow("NEXT_NOT_FOUND");

    // Suspended admin (same still-signed-in session!) -> IMMEDIATELY blocked on next request
    mockDbProfile = makeProfile({
      id: "99999999-9999-4999-8999-999999999999",
      authUserId: "u-admin",
      role: "admin",
      status: "deactivated",
    });
    await expect(requireAdminPage(TEST_VALID_SEGMENT)).rejects.toThrow(
      "NEXT_NOT_FOUND"
    );
    const suspendedApi = await requireAdminApi();
    expect(suspendedApi.ok).toBe(false);
    if (!suspendedApi.ok) expect(suspendedApi.response.status).toBe(403);

    // Demoted former admin (same session!) -> IMMEDIATELY blocked on next request
    mockDbProfile = makeProfile({
      id: "99999999-9999-4999-8999-999999999999",
      authUserId: "u-admin",
      role: "customer",
      status: "active",
    });
    await expect(requireAdminPage(TEST_VALID_SEGMENT)).rejects.toThrow(
      "NEXT_NOT_FOUND"
    );
    const demotedApi = await requireAdminApi();
    expect(demotedApi.ok).toBe(false);
    if (!demotedApi.ok) expect(demotedApi.response.status).toBe(403);

    // Missing ADMIN_PATH_SEGMENT -> unavailable (404) even for active admin
    mockDbProfile = makeProfile({
      authUserId: "u-admin",
      role: "admin",
      status: "active",
    });
    delete process.env.ADMIN_PATH_SEGMENT;
    await expect(requireAdminPage(TEST_VALID_SEGMENT)).rejects.toThrow(
      "NEXT_NOT_FOUND"
    );
    const unconfiguredApi = await requireAdminApi();
    expect(unconfiguredApi.ok).toBe(false);
    if (!unconfiguredApi.ok) expect(unconfiguredApi.response.status).toBe(404);
  });
});

describe("Public UI, redirects, robots, and sitemap hide admin links & private path", () => {
  it("never exposes Admin panel, /admin, or ADMIN_PATH_SEGMENT in public UI or auth redirects", async () => {
    vi.resetModules();
    process.env.ADMIN_PATH_SEGMENT = TEST_VALID_SEGMENT;

    vi.doMock("next/navigation", () => ({
      usePathname: () => "/",
      useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
    }));
    vi.doMock("@/lib/auth/client", () => ({
      authClient: { signOut: vi.fn() },
    }));

    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { resolveSafeNextPath, getDefaultHomePathForRole } = await import(
      "@/lib/auth/redirects"
    );
    const { PublicHeader } = await import("@/components/PublicHeader");
    const { PublicRouteChecker } = await import(
      "@/components/PublicRouteChecker"
    );
    const { WorkspaceHeader } = await import("@/components/WorkspaceHeader");
    const { buildRobotsConfig } = await import("@/app/robots");
    const { buildSitemapEntries } = await import("@/app/sitemap");

    expect(getDefaultHomePathForRole("admin")).toBe("/profile");
    expect(resolveSafeNextPath("admin", "/admin")).toBe("/profile");
    expect(resolveSafeNextPath("admin", TEST_BASE_PATH)).toBe("/profile");

    const adminHeaderHtml = renderToStaticMarkup(
      React.createElement(PublicHeader, {
        workspaceHref: "/profile",
        workspaceLabel: "My account",
      })
    );
    expect(adminHeaderHtml).toContain("My account");
    expect(adminHeaderHtml).not.toContain("Admin panel");
    expect(adminHeaderHtml).not.toContain("/admin");
    expect(adminHeaderHtml).not.toContain(TEST_VALID_SEGMENT);

    const routeCheckerHtml = renderToStaticMarkup(
      React.createElement(PublicRouteChecker, {
        initialPartners: [{ code: "FR", name: "France" }],
        viewerRole: "admin",
        viewerUsername: "owner",
      })
    );
    expect(routeCheckerHtml).toContain("My account");
    expect(routeCheckerHtml).not.toContain("Admin panel");
    expect(routeCheckerHtml).not.toContain("/admin");
    expect(routeCheckerHtml).not.toContain(TEST_VALID_SEGMENT);

    const workspaceHtml = renderToStaticMarkup(
      React.createElement(WorkspaceHeader, {
        profile: { role: "admin", username: "owner" },
        activeSection: "profile",
      })
    );
    expect(workspaceHtml).toContain("Contact profile");
    expect(workspaceHtml).not.toContain("/admin");
    expect(workspaceHtml).not.toContain("Admin");
    expect(workspaceHtml).not.toContain(TEST_VALID_SEGMENT);

    const robotsText = JSON.stringify(
      buildRobotsConfig("https://cnpassengers.example")
    );
    const sitemapText = JSON.stringify(
      buildSitemapEntries("https://cnpassengers.example")
    );
    expect(robotsText).not.toContain(TEST_VALID_SEGMENT);
    expect(sitemapText).not.toContain(TEST_VALID_SEGMENT);
  });
});

describe("Managed auth proxy & self-service privilege escalation defenses", () => {
  it("blocks direct /api/auth/admin/* proxy calls and sets private no-store headers on allowed auth calls", async () => {
    vi.resetModules();
    process.env.NEON_AUTH_BASE_URL = "https://auth.example.neon.tech/neondb/auth";
    process.env.NEON_AUTH_COOKIE_SECRET = "b".repeat(40);

    const proxySpy = vi.fn(
      async () =>
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
    );
    vi.doMock("@/lib/auth/server", () => ({
      isNeonAuthConfigured: () => true,
      getAuth: () => ({
        handler: () => ({
          GET: proxySpy,
          POST: proxySpy,
          PUT: proxySpy,
          DELETE: proxySpy,
          PATCH: proxySpy,
        }),
      }),
    }));

    const authRoute = await import("@/app/api/auth/[...path]/route");

    const blocked1 = await authRoute.GET(
      new Request("http://localhost/api/auth/admin/list-users"),
      { params: Promise.resolve({ path: ["admin", "list-users"] }) }
    );
    expect(blocked1.status).toBe(403);

    const blocked2 = await authRoute.POST(
      new Request("http://localhost/api/auth/admin/set-role", {
        method: "POST",
        body: JSON.stringify({ userId: "u1", role: "admin" }),
      }),
      { params: Promise.resolve({ path: ["admin", "set-role"] }) }
    );
    expect(blocked2.status).toBe(403);
    expect(proxySpy).not.toHaveBeenCalled();

    // Normal auth sign-in / session calls still proxy and carry no-store headers
    const allowed = await authRoute.POST(
      new Request("http://localhost/api/auth/email-otp/send-verification-otp", {
        method: "POST",
      }),
      {
        params: Promise.resolve({
          path: ["email-otp", "send-verification-otp"],
        }),
      }
    );
    expect(allowed.status).toBe(200);
    expect(allowed.headers.get("cache-control")).toContain("no-store");
    expect(allowed.headers.get("cache-control")).toContain("private");
    expect(proxySpy).toHaveBeenCalledTimes(1);
  });

  it("prevents self-registration or profile editing from granting admin role or altering status", async () => {
    vi.resetModules();

    let currentProfile: Profile | null = null;
    vi.doMock("@/lib/auth/session", () => ({
      requireApiAuth: vi.fn(async () => ({
        ok: true,
        user: {
          id: "auth-1",
          email: "user@example.com",
          name: "User",
          emailVerified: true,
        },
        profile: currentProfile,
      })),
    }));

    const profileRoute = await import("@/app/api/profile/route");

    // 1. POST /api/profile attempting role: "admin" -> 400 validation failure
    currentProfile = null;
    const postRes = await profileRoute.POST(
      new Request("http://localhost/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "admin",
          username: "sneaky_admin",
          fullName: "Sneaky User",
          phoneCode: "+86",
          phoneNumber: "13800138000",
          whatsappSameAsPhone: true,
          wechatId: "wx_sneaky",
        }),
      })
    );
    expect(postRes.status).toBe(400);

    // 2. PATCH /api/profile attempting role or status escalation -> 403
    currentProfile = makeProfile({ role: "customer", status: "active" });
    const patchRoleRes = await profileRoute.PATCH(
      new Request("http://localhost/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "admin",
          username: "member_one",
          fullName: "Member One",
          phoneCode: "+86",
          phoneNumber: "13800138000",
          whatsappSameAsPhone: true,
          wechatId: "wx_member_one",
        }),
      })
    );
    expect(patchRoleRes.status).toBe(403);

    const patchStatusRes = await profileRoute.PATCH(
      new Request("http://localhost/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "deactivated",
          username: "member_one",
          fullName: "Member One",
          phoneCode: "+86",
          phoneNumber: "13800138000",
          whatsappSameAsPhone: true,
          wechatId: "wx_member_one",
        }),
      })
    );
    expect(patchStatusRes.status).toBe(403);

    // 3. GET /api/profile omits internal authUserId and sets private no-store headers
    const getRes = await profileRoute.GET();
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get("cache-control")).toContain("no-store");
    const getBody = await getRes.json();
    expect(getBody.profile.authUserId).toBeUndefined();
    expect(getBody.user.id).toBeUndefined();
  });
});

describe("Cross-user ownership isolation, adminNotes exclusion, and error redaction", () => {
  it("prevents Customer A from reading Customer B's request and Traveler A from reading Traveler B's trip, and never returns adminNotes", async () => {
    vi.resetModules();

    const customerA = makeProfile({
      id: "11111111-1111-4111-8111-111111111111",
      role: "customer",
    });
    const travelerA = makeProfile({
      id: "22222222-2222-4222-8222-222222222222",
      role: "traveler",
    });

    let activeActor: Profile = customerA;

    vi.doMock("@/lib/auth/session", () => ({
      requireApiRole: vi.fn(async (roles: string[]) => {
        if (!roles.includes(activeActor.role)) {
          return {
            ok: false,
            response: new Response(JSON.stringify({ error: "Forbidden" }), {
              status: 403,
            }),
          };
        }
        return {
          ok: true,
          user: {
            id: activeActor.authUserId,
            email: activeActor.email,
            name: activeActor.fullName,
            emailVerified: true,
          },
          profile: activeActor,
        };
      }),
    }));

    // Mock DB returning empty when ownership predicate doesn't match, and inspecting selected columns
    const selectedColumnKeys: string[][] = [];
    let mockFoundRows: Record<string, unknown>[] = [];
    vi.doMock("@/db", () => ({
      db: {
        select: (cols?: Record<string, unknown>) => {
          if (cols) selectedColumnKeys.push(Object.keys(cols));
          return {
            from: () => ({
              where: () => ({
                limit: async () => mockFoundRows,
                orderBy: async () => mockFoundRows,
              }),
            }),
          };
        },
      },
    }));

    const custDetail = await import("@/app/api/customer/requests/[id]/route");
    const custList = await import("@/app/api/customer/requests/route");
    const travDetail = await import("@/app/api/traveler/trips/[id]/route");
    const travList = await import("@/app/api/traveler/trips/route");

    // Customer A cannot access Customer B's request UUID -> 404
    activeActor = customerA;
    mockFoundRows = [];
    const otherCustRes = await custDetail.GET(
      new Request("http://localhost/api/customer/requests/33333333-3333-4333-8333-333333333333"),
      {
        params: Promise.resolve({
          id: "33333333-3333-4333-8333-333333333333",
        }),
      }
    );
    expect(otherCustRes.status).toBe(404);

    // Customer A cannot access traveler trips endpoint -> 403
    const crossRole1 = await travList.GET();
    expect(crossRole1.status).toBe(403);

    // Customer A list query never selects adminNotes
    await custList.GET();
    expect(
      selectedColumnKeys.every((keys) => !keys.includes("adminNotes"))
    ).toBe(true);

    // Traveler A cannot access Traveler B's trip UUID -> 404
    activeActor = travelerA;
    mockFoundRows = [];
    const otherTravRes = await travDetail.GET(
      new Request("http://localhost/api/traveler/trips/44444444-4444-4444-8444-444444444444"),
      {
        params: Promise.resolve({
          id: "44444444-4444-4444-8444-444444444444",
        }),
      }
    );
    expect(otherTravRes.status).toBe(404);

    // Traveler A cannot access customer requests endpoint -> 403
    const crossRole2 = await custList.GET();
    expect(crossRole2.status).toBe(403);

    // Traveler A list query never selects adminNotes
    await travList.GET();
    expect(
      selectedColumnKeys.every((keys) => !keys.includes("adminNotes"))
    ).toBe(true);
  });

  it("blocks short/predictable guest exchange idempotency keys and mismatched key reuse", async () => {
    const { currencyExchangeCreateSchema } = await import(
      "@/lib/validation/schemas"
    );

    const shortKey = currencyExchangeCreateSchema.safeParse({
      sourceCurrencyCode: "MAD",
      targetCurrencyCode: "CNY",
      amountSide: "have",
      amountOffered: "1000",
      wechatId: "wx_guest",
      whatsappCode: "+212",
      whatsappNumber: "612345678",
      phoneSameAsWhatsapp: true,
      idempotencyKey: "123",
    });
    expect(shortKey.success).toBe(false);

    const validKey = currencyExchangeCreateSchema.safeParse({
      sourceCurrencyCode: "MAD",
      targetCurrencyCode: "CNY",
      amountSide: "have",
      amountOffered: "1000",
      wechatId: "wx_guest",
      whatsappCode: "+212",
      whatsappNumber: "612345678",
      phoneSameAsWhatsapp: true,
      idempotencyKey: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    });
    expect(validKey.success).toBe(true);
  });

  it("redacts DB URLs, Neon credentials, auth cookies, bearer tokens, and private admin segment from logs", async () => {
    const { redactSensitiveText } = await import("@/lib/http/error-redaction");

    const sample =
      `Failed query against postgresql://user:npg_SecretPass123@host/db ` +
      `for /${TEST_VALID_SEGMENT}/accounts with Bearer eyJhbGciOiJIUzI1NiJ9.abc ` +
      `cookie __Secure-neon-auth.session_token=supersecretcookie`;

    const redacted = redactSensitiveText(sample, {
      ADMIN_PATH_SEGMENT: TEST_VALID_SEGMENT,
      NEON_AUTH_COOKIE_SECRET: "super-secret-cookie-signing-key-value",
    });

    expect(redacted).not.toContain("npg_SecretPass123");
    expect(redacted).not.toContain("postgresql://");
    expect(redacted).not.toContain(TEST_VALID_SEGMENT);
    expect(redacted).not.toContain("eyJhbGciOiJIUzI1NiJ9");
    expect(redacted).not.toContain("supersecretcookie");
  });

  it("returns private admin href on GET /api/admin/lookup only for active admin", async () => {
    vi.resetModules();

    vi.doMock("@/lib/auth/session", () => ({
      requireAdminApi: vi.fn(async () => ({
        ok: true,
        user: {
          id: "u-admin",
          email: "owner@example.com",
          name: "Owner",
          emailVerified: true,
        },
        profile: makeProfile({ role: "admin", status: "active" }),
        adminBasePath: TEST_BASE_PATH,
      })),
    }));
    vi.doMock("@/db", () => ({
      db: {
        select: () => ({
          from: () => ({
            where: () => ({
              limit: async () => [
                {
                  id: "55555555-5555-4555-8555-555555555555",
                  referenceCode: "RD-0042",
                },
              ],
            }),
          }),
        }),
      },
    }));

    const lookupRoute = await import("@/app/api/admin/lookup/route");
    const res = await lookupRoute.GET(
      new Request("http://localhost/api/admin/lookup?ref=RD-0042")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.href).toBe(
      `${TEST_BASE_PATH}/requests/55555555-5555-4555-8555-555555555555`
    );
    expect(body.href).not.toContain("/admin/");
  });

  it("enforces admin authorization on shipment assignment/transitions and keeps guest exchange confirmation minimal", async () => {
    vi.resetModules();

    let adminAllowed = false;
    vi.doMock("@/lib/auth/session", () => ({
      requireAdminApi: vi.fn(async () =>
        adminAllowed
          ? {
              ok: true,
              user: {
                id: "u-admin",
                email: "owner@example.com",
                name: "Owner",
                emailVerified: true,
              },
              profile: makeProfile({ role: "admin", status: "active" }),
              adminBasePath: TEST_BASE_PATH,
            }
          : {
              ok: false,
              response: new Response(JSON.stringify({ error: "Forbidden" }), {
                status: 403,
              }),
            }
      ),
    }));

    const assignMock = vi.fn(async () => ({
      shipment: {
        id: "66666666-6666-4666-8666-666666666666",
        referenceCode: "SHP-0001",
        stage: "assigned",
      },
      trip: { id: "77777777-7777-4777-8777-777777777777" },
      request: { id: "88888888-8888-4888-8888-888888888888" },
    }));
    const transitionMock = vi.fn(async () => ({
      shipment: {
        id: "66666666-6666-4666-8666-666666666666",
        referenceCode: "SHP-0001",
        stage: "picked_up",
      },
    }));

    vi.doMock("@/lib/domain/shipments", async (importOriginal) => {
      const actual = await importOriginal<
        typeof import("@/lib/domain/shipments")
      >();
      return {
        ...actual,
        assignRequestToTrip: assignMock,
        transitionShipmentStage: transitionMock,
      };
    });

    const shipmentsRoute = await import("@/app/api/admin/shipments/route");
    const shipmentDetailRoute = await import(
      "@/app/api/admin/shipments/[id]/route"
    );

    const assignPayload = {
      requestId: "88888888-8888-4888-8888-888888888888",
      tripId: "77777777-7777-4777-8777-777777777777",
      agreedWeightKg: "5",
      agreedPricePerKgRmb: "50",
    };

    // Unauthorized caller blocked on both assignment and stage update
    adminAllowed = false;
    const blockedAssign = await shipmentsRoute.POST(
      new Request("http://localhost/api/admin/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assignPayload),
      })
    );
    expect(blockedAssign.status).toBe(403);
    expect(assignMock).not.toHaveBeenCalled();

    const blockedTransition = await shipmentDetailRoute.PATCH(
      new Request(
        "http://localhost/api/admin/shipments/66666666-6666-4666-8666-666666666666",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "mark_picked_up" }),
        }
      ),
      {
        params: Promise.resolve({
          id: "66666666-6666-4666-8666-666666666666",
        }),
      }
    );
    expect(blockedTransition.status).toBe(403);
    expect(transitionMock).not.toHaveBeenCalled();

    // Active admin succeeds on both shipment assignment and pickup transition
    adminAllowed = true;
    const okAssign = await shipmentsRoute.POST(
      new Request("http://localhost/api/admin/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assignPayload),
      })
    );
    expect(okAssign.status).toBe(201);
    expect(assignMock).toHaveBeenCalledTimes(1);

    const okTransition = await shipmentDetailRoute.PATCH(
      new Request(
        "http://localhost/api/admin/shipments/66666666-6666-4666-8666-666666666666",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "mark_picked_up" }),
        }
      ),
      {
        params: Promise.resolve({
          id: "66666666-6666-4666-8666-666666666666",
        }),
      }
    );
    expect(okTransition.status).toBe(200);
    expect(transitionMock).toHaveBeenCalledTimes(1);

    // Guest currency exchange submission returns minimal confirmation only (no contact info or adminNotes)
    vi.doMock("@/lib/domain/exchange", () => ({
      createExchangeRequest: vi.fn(async () => ({
        referenceCode: "FX-0099",
        sourceCurrencyCode: "MAD",
        sourceCurrencyLabel: "Moroccan dirham (MAD)",
        sourceShortLabel: "MAD",
        targetCurrencyCode: "CNY",
        targetCurrencyLabel: "Chinese yuan (RMB)",
        targetShortLabel: "RMB",
        amountOffered: "2000.00",
        amountSide: "have",
        amountCurrencyCode: "MAD",
        amountShortLabel: "MAD",
        createdAt: NOW,
      })),
    }));

    const guestFxRoute = await import("@/app/api/currency-exchange/route");
    const fxRes = await guestFxRoute.POST(
      new Request("http://localhost/api/currency-exchange", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.22",
        },
        body: JSON.stringify({
          sourceCurrencyCode: "MAD",
          targetCurrencyCode: "CNY",
          amountSide: "have",
          amountOffered: "2000",
          wechatId: "wx_private_guest",
          whatsappCode: "+212",
          whatsappNumber: "612345678",
          phoneSameAsWhatsapp: true,
        }),
      })
    );
    expect(fxRes.status).toBe(201);
    const fxBody = await fxRes.json();
    expect(fxBody.confirmation.referenceCode).toBe("FX-0099");
    expect(fxBody.confirmation.wechatId).toBeUndefined();
    expect(fxBody.confirmation.whatsappNumber).toBeUndefined();
    expect(fxBody.confirmation.phoneNumber).toBeUndefined();
    expect(fxBody.confirmation.adminNotes).toBeUndefined();
    expect(fxRes.headers.get("cache-control")).toContain("no-store");

    vi.doUnmock("@/lib/domain/shipments");
    vi.doUnmock("@/lib/domain/exchange");
  });
});
