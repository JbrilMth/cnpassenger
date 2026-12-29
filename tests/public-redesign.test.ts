import { afterEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/db/schema";

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  const now = new Date("2026-12-05T12:00:00Z");
  return {
    id: "profile-1",
    authUserId: "auth-1",
    email: "user@example.com",
    role: "customer",
    status: "active",
    username: "sample_user",
    fullName: "Sample User",
    phoneCode: "+86",
    phoneNumber: "13800138000",
    phoneE164: "+8613800138000",
    whatsappSameAsPhone: true,
    whatsappCode: "+86",
    whatsappNumber: "13800138000",
    whatsappE164: "+8613800138000",
    wechatId: "sample_wx",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("Site config, sitemap, and robots rules", () => {
  it("ignores localhost and unconfigured URLs while accepting real public origins", async () => {
    const {
      getConfiguredSiteUrl,
      getPublicSupportEmail,
      createPublicPageMetadata,
    } = await import("@/lib/config/site");

    expect(getConfiguredSiteUrl({})).toBeNull();
    expect(
      getConfiguredSiteUrl({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000" })
    ).toBeNull();
    expect(
      getConfiguredSiteUrl({ SITE_URL: "http://127.0.0.1:3000" })
    ).toBeNull();
    expect(
      getConfiguredSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://cn.local" })
    ).toBeNull();

    expect(
      getConfiguredSiteUrl({
        NEXT_PUBLIC_SITE_URL: "https://cnpassengers.example/welcome",
      })
    ).toBe("https://cnpassengers.example");

    expect(getPublicSupportEmail({})).toBeNull();
    expect(
      getPublicSupportEmail({
        NEXT_PUBLIC_SUPPORT_EMAIL: "help@cnpassengers.example",
      })
    ).toBe("help@cnpassengers.example");

    const localMeta = createPublicPageMetadata({
      title: "Test Page | CNPassengers",
      description: "Test description",
      pathname: "/send-an-item",
      env: { NEXT_PUBLIC_SITE_URL: "http://localhost:3000" },
    });
    expect(localMeta.alternates).toBeUndefined();
    expect(localMeta.openGraph?.images).toBeUndefined();
    expect(localMeta.twitter?.images).toBeUndefined();

    const prodMeta = createPublicPageMetadata({
      title: "Test Page | CNPassengers",
      description: "Test description",
      pathname: "/send-an-item",
      env: { NEXT_PUBLIC_SITE_URL: "https://cnpassengers.example" },
    });
    expect(prodMeta.alternates?.canonical).toBe(
      "https://cnpassengers.example/send-an-item"
    );
    expect(prodMeta.openGraph?.images).toBeTruthy();
  });

  it("generates empty sitemap when unconfigured and only public routes when configured", async () => {
    const { buildSitemapEntries } = await import("@/app/sitemap");
    const { buildRobotsConfig } = await import("@/app/robots");

    expect(buildSitemapEntries(null)).toEqual([]);

    const entries = buildSitemapEntries("https://cnpassengers.example");
    const urls = entries.map((e) => e.url);
    expect(urls).toEqual([
      "https://cnpassengers.example/",
      "https://cnpassengers.example/fr",
      "https://cnpassengers.example/send-an-item",
      "https://cnpassengers.example/fr/send-an-item",
      "https://cnpassengers.example/for-travelers",
      "https://cnpassengers.example/fr/for-travelers",
      "https://cnpassengers.example/currency-exchange",
      "https://cnpassengers.example/fr/currency-exchange",
      "https://cnpassengers.example/privacy",
      "https://cnpassengers.example/fr/privacy",
    ]);

    const robotsLocal = buildRobotsConfig(null);
    expect(robotsLocal.sitemap).toBeUndefined();

    const robotsProd = buildRobotsConfig("https://cnpassengers.example");
    expect(robotsProd.sitemap).toBe("https://cnpassengers.example/sitemap.xml");
    const firstRule = Array.isArray(robotsProd.rules)
      ? robotsProd.rules[0]
      : robotsProd.rules;
    expect(firstRule.disallow).toContain("/admin");
    expect(firstRule.disallow).toContain("/apply/");
  });
});

describe("Public header session lookup and safe auth redirect helpers", () => {
  it("preserves safe role-matched next paths with query strings and blocks cross-role/external paths", async () => {
    const { resolveSafeNextPath, buildCustomerApplyPath } = await import(
      "@/lib/auth/redirects"
    );

    expect(buildCustomerApplyPath("cn", "fr")).toBe(
      "/customer/apply?from=CN&to=FR"
    );
    expect(buildCustomerApplyPath("", "")).toBe("/customer/apply");
    expect(buildCustomerApplyPath("invalid", "fr")).toBe(
      "/customer/apply?to=FR"
    );

    expect(
      resolveSafeNextPath("customer", "/customer/apply?from=CN&to=FR")
    ).toBe("/customer/apply?from=CN&to=FR");
    expect(
      resolveSafeNextPath("traveler", "/traveler/apply")
    ).toBe("/traveler/apply");

    // Cross-role and open redirect attempts fall back safely
    expect(
      resolveSafeNextPath("traveler", "/customer/apply?from=CN&to=FR")
    ).toBe("/traveler");
    expect(
      resolveSafeNextPath("customer", "//evil.com/customer/apply")
    ).toBe("/customer");
    expect(
      resolveSafeNextPath("customer", "https://evil.com")
    ).toBe("/customer");
  });

  it("falls back to read-only /get-session lookup if @neon/auth throws cookie mutation error in RSC", async () => {
    vi.resetModules();
    process.env.NEON_AUTH_BASE_URL = "https://auth.example.neon.tech/neondb/auth";

    vi.doMock("next/server", () => ({
      connection: vi.fn().mockResolvedValue(undefined),
    }));
    vi.doMock("next/navigation", () => ({
      redirect: vi.fn(),
    }));
    vi.doMock("next/headers", () => ({
      headers: vi.fn().mockResolvedValue({
        get: (name: string) => {
          if (name === "cookie") {
            return "__Secure-neon-auth.session_token=abc123; other_cookie=ignored";
          }
          if (name === "origin") return "https://cnpassengers.example";
          return null;
        },
      }),
    }));
    vi.doMock("@/lib/auth/server", () => ({
      isNeonAuthConfigured: () => true,
      getAuth: () => ({
        getSession: vi
          .fn()
          .mockRejectedValue(
            new Error(
              "Cookies can only be modified in a Server Action or Route Handler."
            )
          ),
      }),
    }));

    const expectedProfile = makeProfile({ role: "traveler", username: "lin" });
    vi.doMock("@/db", () => ({
      db: {
        select: () => ({
          from: () => ({
            where: () => ({
              limit: vi.fn().mockResolvedValue([expectedProfile]),
            }),
          }),
        }),
      },
    }));

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            id: "auth-1",
            email: "lin@example.com",
            name: "Lin",
            emailVerified: true,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const {
      getAuthContext,
      getPublicHeaderStateFromContext,
      isCookieMutationError,
    } = await import("@/lib/auth/session");

    expect(
      isCookieMutationError(
        new Error(
          "Cookies can only be modified in a Server Action or Route Handler"
        )
      )
    ).toBe(true);

    const ctx = await getAuthContext();
    expect(ctx?.user.email).toBe("lin@example.com");
    expect(ctx?.profile?.username).toBe("lin");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    expect(getPublicHeaderStateFromContext(null)).toEqual({
      workspaceHref: null,
      workspaceLabel: null,
    });
    expect(
      getPublicHeaderStateFromContext({
        user: ctx!.user,
        profile: null,
      })
    ).toEqual({
      workspaceHref: "/onboarding",
      workspaceLabel: "My account",
    });
    expect(getPublicHeaderStateFromContext(ctx)).toEqual({
      workspaceHref: "/traveler",
      workspaceLabel: "My account",
    });
    expect(
      getPublicHeaderStateFromContext({
        user: ctx!.user,
        profile: makeProfile({ role: "admin" }),
      })
    ).toEqual({
      workspaceHref: "/profile",
      workspaceLabel: "My account",
    });
  });
});

describe("Homepage conversation, navy exchange band, route checker, and service pages", () => {
  it("renders the exact four-message illustrative conversation without caption or chat controls", async () => {
    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { HeroConversation } = await import("@/components/HeroConversation");

    const html = renderToStaticMarkup(React.createElement(HeroConversation));

    const m1 = html.indexOf("Yo bro, any extra kilos from Shanghai to Paris?");
    const m2 = html.indexOf(
      "Yeah bro, I’ve got someone flying in 3 days. What do you need to send?"
    );
    const m3 = html.indexOf("Just a jacket for my brother. About 1 kg.");
    const m4 = html.indexOf(
      "Got you. I’ll check if they’ve got room and message you the price."
    );

    expect(m1).toBeGreaterThan(-1);
    expect(m2).toBeGreaterThan(m1);
    expect(m3).toBeGreaterThan(m2);
    expect(m4).toBeGreaterThan(m3);

    expect(html).toContain(
      'aria-label="Illustration of a customer asking CNPassengers about sending a jacket."'
    );
    expect(html).not.toContain("Example conversation.");
    expect(html).toContain("Customer: ");
    expect(html).toContain("CNPassengers: ");
    expect(html).toContain("icon.svg");
    expect(html).not.toContain("<input");
    expect(html).not.toContain("<textarea");
    expect(html).not.toContain("<button");
  });

  it("renders interactive homepage exchange quote slip when partners are enabled and paused state when none are active", async () => {
    vi.resetModules();
    vi.doMock("next/navigation", () => ({
      useRouter: () => ({ push: vi.fn() }),
    }));

    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { HomepageExchangeBandView } = await import(
      "@/components/HomepageExchangeSection"
    );

    const activeHtml = renderToStaticMarkup(
      React.createElement(HomepageExchangeBandView, {
        partnerCurrencies: [
          {
            code: "DZD",
            name: "Algerian Dinar",
            shortLabel: "DZD",
            displayLabel: "Algerian Dinar (DZD)",
          },
          {
            code: "MAD",
            name: "Moroccan dirham",
            shortLabel: "MAD",
            displayLabel: "Moroccan dirham (MAD)",
          },
        ],
      })
    );
    expect(activeHtml).toContain("shanghai-waterfront.jpg");
    expect(activeHtml).toContain("Exchange Chinese yuan");
    expect(activeHtml).not.toContain("Exchange Chinese yuan.");
    expect(activeHtml).toContain(
      "Choose your currencies and amount. We’ll message you a rate."
    );
    expect(activeHtml).not.toContain("Have dirhams?");
    expect(activeHtml).not.toContain("For example");
    expect(activeHtml).not.toContain("7,000");
    expect(activeHtml).not.toContain("3,500");
    expect(activeHtml).toContain("I have");
    expect(activeHtml).toContain("I want");
    expect(activeHtml).toContain('aria-label="Swap currencies"');
    expect(activeHtml).toContain("Select currency");
    expect(activeHtml).toContain("Chinese yuan (RMB)");
    expect(activeHtml).toContain("Moroccan dirham (MAD)");
    expect(activeHtml).toContain("Algerian Dinar (DZD)");
    expect(activeHtml).toContain('aria-label="Amount mode"');
    expect(activeHtml).toContain("Amount I have");
    expect(activeHtml).toContain("Amount I want");
    expect(activeHtml).toContain('placeholder="Enter your amount"');
    expect(activeHtml).toContain("Get my exchange quote");
    expect(activeHtml).toContain(
      "No account needed. We aim to reply in 5–10 minutes."
    );

    const pausedHtml = renderToStaticMarkup(
      React.createElement(HomepageExchangeBandView, { partnerCurrencies: [] })
    );
    expect(pausedHtml).toContain(
      "Currency exchange requests are currently paused."
    );
    expect(pausedHtml).not.toContain("Get my exchange quote");
    expect(pausedHtml).not.toContain("5–10 minutes");

    const errorHtml = renderToStaticMarkup(
      React.createElement(HomepageExchangeBandView, {
        partnerCurrencies: [],
        loadError: true,
      })
    );
    expect(errorHtml).toContain(
      "We couldn’t load available currencies right now."
    );
    expect(errorHtml).toContain("Try again");
    expect(errorHtml).not.toContain(
      "Currency exchange requests are currently paused."
    );
  });

  it("renders homepage sections A-E in exact order with required copy and FAQ link to #check-route", async () => {
    vi.resetModules();
    vi.doMock("next/navigation", () => ({
      usePathname: () => "/",
      useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
    }));
    vi.doMock("@/components/PublicHeaderServer", async () => {
      const React = await import("react");
      const { PublicHeader } = await import("@/components/PublicHeader");
      return {
        PublicSiteHeader: () => React.createElement(PublicHeader, {}),
      };
    });
    vi.doMock("@/components/HomepageExchangeSection", async () => {
      const React = await import("react");
      const actual = await vi.importActual<
        typeof import("@/components/HomepageExchangeSection")
      >("@/components/HomepageExchangeSection");
      return {
        ...actual,
        HomepageExchangeSection: () =>
          React.createElement(actual.HomepageExchangeBandView, {
            partnerCurrencies: [
              {
                code: "MAD",
                name: "Moroccan dirham",
                shortLabel: "MAD",
                displayLabel: "Moroccan dirham (MAD)",
              },
            ],
          }),
      };
    });
    vi.doMock("@/components/PublicFooter", async () => {
      const React = await import("react");
      return {
        PublicFooter: () =>
          React.createElement(
            "footer",
            null,
            "Send an item, offer suitcase space, or ask us for an RMB exchange quote."
          ),
      };
    });

    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { default: HomePage } = await import("@/app/(en)/page");

    const html = renderToStaticMarkup(React.createElement(HomePage));

    const heroIdx = html.indexOf("Sending something to or from China?");
    const chatIdx = html.indexOf(
      "Yo bro, any extra kilos from Shanghai to Paris?"
    );
    const exchangeIdx = html.indexOf("Exchange Chinese yuan");
    const travelerIdx = html.indexOf(
      "Got spare kilos on your next flight?"
    );
    const faqIdx = html.indexOf("Before you send or travel");
    const footerIdx = html.indexOf("<footer");

    expect(heroIdx).toBeGreaterThan(-1);
    expect(chatIdx).toBeGreaterThan(heroIdx);
    expect(exchangeIdx).toBeGreaterThan(chatIdx);
    expect(travelerIdx).toBeGreaterThan(exchangeIdx);
    expect(faqIdx).toBeGreaterThan(travelerIdx);
    expect(footerIdx).toBeGreaterThan(faqIdx);

    expect(html).toContain("Looking to exchange RMB?");
    expect(html).toContain("hero-packing.jpg");
    expect(html).toContain("Offer suitcase space");
    expect(html).toContain('href="/send-an-item#check-route"');
    expect(html).toContain("Check the two countries");
    expect(html).toContain("Do I need an account for a currency quote?");

    const lower = html.toLowerCase();
    expect(lower).not.toContain("example conversation.");
    expect(lower).not.toContain("reviews incoming submissions");
    expect(lower).not.toContain("enabled partner currency");
    expect(lower).not.toContain("candidate item");
    expect(lower).not.toContain("quote the other side");
  });

  it("handles public route checker valid, paused, error, and traveler permission states cleanly", async () => {
    vi.resetModules();
    vi.doMock("next/navigation", () => ({
      useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
    }));
    vi.doMock("@/lib/auth/client", () => ({
      authClient: { signOut: vi.fn() },
    }));

    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { isValidRoutePair, HOME_COUNTRY } = await import(
      "@/components/RouteCountryFields"
    );
    const { PublicRouteChecker } = await import(
      "@/components/PublicRouteChecker"
    );

    const partners = [
      { code: "FR", name: "France" },
      { code: "MA", name: "Morocco" },
    ];
    expect(isValidRoutePair("CN", "FR", HOME_COUNTRY, partners)).toBe(true);
    expect(isValidRoutePair("MA", "CN", HOME_COUNTRY, partners)).toBe(true);
    expect(isValidRoutePair("FR", "MA", HOME_COUNTRY, partners)).toBe(false);
    expect(isValidRoutePair("CN", "DE", HOME_COUNTRY, partners)).toBe(false);

    const guestHtml = renderToStaticMarkup(
      React.createElement(PublicRouteChecker, {
        initialPartners: partners,
        viewerRole: "guest",
      })
    );
    expect(guestHtml).toContain("Where’s it going?");
    expect(guestHtml).toContain("Choose a country");
    expect(guestHtml).toContain("Continue with this route");
    expect(guestHtml).toContain("You’ll sign in to finish your request.");

    const pausedHtml = renderToStaticMarkup(
      React.createElement(PublicRouteChecker, {
        initialPartners: [],
        viewerRole: "guest",
      })
    );
    expect(pausedHtml).toContain("Delivery requests are currently paused.");
    expect(pausedHtml).not.toContain("Continue with this route");

    const errorHtml = renderToStaticMarkup(
      React.createElement(PublicRouteChecker, {
        initialPartners: [],
        initialLoadError: true,
        viewerRole: "guest",
      })
    );
    expect(errorHtml).toContain("We couldn’t load the countries. Try again.");
    expect(errorHtml).toContain("Try again");

    const travelerHtml = renderToStaticMarkup(
      React.createElement(PublicRouteChecker, {
        initialPartners: partners,
        viewerRole: "traveler",
        viewerUsername: "pilot",
      })
    );
    expect(travelerHtml).toContain("traveler account");
    expect(travelerHtml).toContain("Go to My Trips");
    expect(travelerHtml).toContain("Sign out");
    expect(travelerHtml).not.toContain("Continue with this route");
  });

  it("renders traveler page copy and role-aware actions cleanly", async () => {
    vi.resetModules();
    let mockedCtx: {
      user: { id: string; email: string; name: string; emailVerified: boolean };
      profile: Profile | null;
    } | null = null;

    vi.doMock("next/navigation", () => ({
      useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
      usePathname: () => "/for-travelers",
    }));
    vi.doMock("@/lib/auth/client", () => ({
      authClient: { signOut: vi.fn() },
    }));
    vi.doMock("@/lib/auth/session", () => ({
      getAuthContext: vi.fn(async () => mockedCtx),
      getHomePathForRole: (role: string) =>
        role === "admin"
          ? "/admin"
          : role === "traveler"
            ? "/traveler"
            : "/customer",
    }));

    const { renderToStaticMarkup } = await import("react-dom/server");
    const { RoleAwareServiceAction } = await import(
      "@/components/RoleAwareServiceAction"
    );

    mockedCtx = null;
    const guestHtml = renderToStaticMarkup(
      await RoleAwareServiceAction({
        targetRole: "traveler",
        ctaLabel: "Add my trip",
        guestHelper: "Sign in to add your flight and manage your trip.",
      })
    );
    expect(guestHtml).toContain('href="/apply/traveler"');
    expect(guestHtml).toContain("Add my trip");
    expect(guestHtml).toContain(
      "Sign in to add your flight and manage your trip."
    );

    mockedCtx = {
      user: { id: "u1", email: "t@example.com", name: "T", emailVerified: true },
      profile: makeProfile({ role: "traveler", username: "flyer" }),
    };
    const travelerHtml = renderToStaticMarkup(
      await RoleAwareServiceAction({
        targetRole: "traveler",
        ctaLabel: "Add my trip",
        guestHelper: "Sign in to add your flight and manage your trip.",
      })
    );
    expect(travelerHtml).toContain('href="/traveler/apply"');
    expect(travelerHtml).toContain("@flyer");
  });

  it("validates currency shortcuts, calling codes, and updated form labels without +212 default", async () => {
    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const {
      BASE_RMB_OPTION,
      CurrencyExchangeForm,
      resolveExchangeShortcutParams,
      shouldClearAmountOnInputChange,
    } = await import("@/components/CurrencyExchangeForm");
    const { computeSourceOnTargetChange } = await import(
      "@/lib/domain/exchange-helpers"
    );
    const { filterCallingCodeOptions } = await import(
      "@/components/CallingCodePicker"
    );

    const madPartner = {
      code: "MAD",
      name: "Moroccan dirham",
      shortLabel: "MAD",
      displayLabel: "Moroccan dirham (MAD)",
    };
    const eurPartner = {
      code: "EUR",
      name: "Euro",
      shortLabel: "EUR",
      displayLabel: "Euro (EUR)",
    };

    expect(
      resolveExchangeShortcutParams({
        from: "MAD",
        to: "CNY",
        side: "have",
        base: BASE_RMB_OPTION,
        partners: [madPartner],
      })
    ).toEqual({
      initialSourceCode: "MAD",
      initialTargetCode: "CNY",
      initialAmountSide: "have",
      initialAmount: "",
      focusAmountOnMount: true,
      focusFieldOnMount: "amount",
      initialNotice: null,
    });

    expect(
      resolveExchangeShortcutParams({
        from: "CNY",
        to: "MAD",
        side: "want",
        amount: "3,500.50",
        base: BASE_RMB_OPTION,
        partners: [madPartner],
      })
    ).toEqual({
      initialSourceCode: "CNY",
      initialTargetCode: "MAD",
      initialAmountSide: "want",
      initialAmount: "3500.50",
      focusAmountOnMount: false,
      focusFieldOnMount: null,
      initialNotice: null,
    });

    // Disabled MAD in MAD -> CNY (side=have) retains CNY in "I want", clears invalid MAD amount, and explains what to pick
    expect(
      resolveExchangeShortcutParams({
        from: "MAD",
        to: "CNY",
        side: "have",
        amount: "7000",
        base: BASE_RMB_OPTION,
        partners: [eurPartner],
      })
    ).toEqual({
      initialSourceCode: "",
      initialTargetCode: "CNY",
      initialAmountSide: "have",
      initialAmount: "",
      focusAmountOnMount: false,
      focusFieldOnMount: "source",
      initialNotice:
        "MAD is no longer available. Please select another available currency for “I have”.",
    });

    // Disabled MAD in MAD -> CNY (side=want, amount=3500 RMB) retains both CNY and valid RMB amount
    expect(
      resolveExchangeShortcutParams({
        from: "MAD",
        to: "CNY",
        side: "want",
        amount: "3500.25",
        base: BASE_RMB_OPTION,
        partners: [eurPartner],
      })
    ).toEqual({
      initialSourceCode: "",
      initialTargetCode: "CNY",
      initialAmountSide: "want",
      initialAmount: "3500.25",
      focusAmountOnMount: false,
      focusFieldOnMount: "source",
      initialNotice:
        "MAD is no longer available. We kept your Chinese yuan (RMB) amount—please select another currency for “I have”.",
    });

    // Disabled MAD in CNY -> MAD (side=have, amount=500 RMB) retains CNY and valid RMB amount
    expect(
      resolveExchangeShortcutParams({
        from: "CNY",
        to: "MAD",
        side: "have",
        amount: "500",
        base: BASE_RMB_OPTION,
        partners: [eurPartner],
      })
    ).toEqual({
      initialSourceCode: "CNY",
      initialTargetCode: "",
      initialAmountSide: "have",
      initialAmount: "500",
      focusAmountOnMount: false,
      focusFieldOnMount: "target",
      initialNotice:
        "MAD is no longer available. We kept your Chinese yuan (RMB) amount—please select another currency for “I want”.",
    });

    // Bidirectional RMB pairing when choosing "I want" first
    expect(
      computeSourceOnTargetChange("MAD", "", [madPartner, eurPartner])
    ).toBe("CNY");
    expect(
      computeSourceOnTargetChange("CNY", "MAD", [madPartner, eurPartner])
    ).toBe("MAD");
    expect(
      computeSourceOnTargetChange("CNY", "CNY", [madPartner, eurPartner])
    ).toBe("");

    // Changing only the OTHER currency preserves amount when active currency & side stay identical
    expect(
      shouldClearAmountOnInputChange({
        prevCurrencyCode: "CNY",
        nextCurrencyCode: "CNY",
        prevSide: "want",
        nextSide: "want",
      })
    ).toBe(false);

    // Switching amount meaning or currency triggers clear
    expect(
      shouldClearAmountOnInputChange({
        prevCurrencyCode: "MAD",
        nextCurrencyCode: "CNY",
        prevSide: "have",
        nextSide: "want",
      })
    ).toBe(true);
    expect(
      shouldClearAmountOnInputChange({
        prevCurrencyCode: "",
        nextCurrencyCode: "",
        prevSide: "have",
        nextSide: "want",
      })
    ).toBe(true);

    // Searchable calling codes
    expect(filterCallingCodeOptions("China").some((c) => c.code === "+86")).toBe(
      true
    );
    expect(
      filterCallingCodeOptions("Morocco").some((c) => c.code === "+212")
    ).toBe(true);
    expect(filterCallingCodeOptions("+33").some((c) => c.country === "France")).toBe(
      true
    );

    const html = renderToStaticMarkup(
      React.createElement(CurrencyExchangeForm, {
        partnerCurrencies: [madPartner],
        initialSourceCode: "MAD",
        initialTargetCode: "CNY",
        initialAmountSide: "have",
      })
    );

    expect(html).toContain("Which amount do you know?");
    expect(html).toContain("Amount I have (MAD)");
    expect(html).toContain("Amount I want (RMB)");
    expect(html).toContain('placeholder="Enter your amount"');
    expect(html).toContain("How can we reach you?");
    expect(html).toContain("Use my WhatsApp number as my phone number.");
    expect(html).toContain("Request my quote");
    // No +212 default and duplicate phone input is hidden when checked
    expect(html).not.toContain('value="+212"');
    expect(html).not.toContain("Your phone number");

    const loadErrorHtml = renderToStaticMarkup(
      React.createElement(CurrencyExchangeForm, {
        partnerCurrencies: [],
        initialLoadError: true,
      })
    );
    expect(loadErrorHtml).toContain(
      "We couldn’t load available currencies right now."
    );
    expect(loadErrorHtml).toContain("Try again");
    expect(loadErrorHtml).not.toContain(
      "Currency exchange requests are currently paused."
    );
  });

  it("uses exact public page search titles and meta descriptions", async () => {
    vi.resetModules();
    vi.doMock("@/db", () => ({ db: {} }));
    vi.doMock("@/lib/domain/exchange", () => ({
      getActiveExchangeCurrencies: vi.fn(),
    }));
    vi.doMock("@/lib/domain/routes", () => ({
      getActiveRouteCountries: vi.fn(),
    }));

    const homeMod = await import("@/app/(en)/page");
    const sendMod = await import("@/app/(en)/send-an-item/page");
    const travelerMod = await import("@/app/(en)/for-travelers/page");
    const fxMod = await import("@/app/(en)/currency-exchange/page");

    expect(homeMod.metadata.title).toBe(
      "CNPassengers | Send Items, Offer Luggage Space & Exchange RMB"
    );
    expect(homeMod.metadata.description).toBe(
      "Send an item with a traveler flying to or from China, offer space on your next flight, or ask CNPassengers for a private RMB exchange quote."
    );

    expect(sendMod.metadata.title).toBe(
      "Send an Item to or from China | CNPassengers"
    );
    expect(sendMod.metadata.description).toBe(
      "Check your route and request a delivery to or from China. If we find a suitable traveler, we’ll contact you with the price and handover details."
    );

    expect(travelerMod.metadata.title).toBe(
      "Earn from Spare Luggage Space on China Flights | CNPassengers"
    );
    expect(travelerMod.metadata.description).toBe(
      "Flying to or from China? Offer your spare kilos, set your price in RMB, and choose what you’re comfortable carrying."
    );

    expect(fxMod.metadata.title).toBe(
      "Chinese Yuan (RMB) Exchange Quotes | CNPassengers"
    );
    expect(fxMod.metadata.description).toBe(
      "Request a private quote to exchange Chinese yuan. Enter the amount you have or want to receive. No account needed."
    );
  });
});
