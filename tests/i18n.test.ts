import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { EN_MESSAGES, FR_MESSAGES } from "@/lib/i18n/messages";

function collectLeafEntries(
  obj: unknown,
  prefix = ""
): Array<{ key: string; value: unknown }> {
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) =>
      collectLeafEntries(item, `${prefix}[${idx}]`)
    );
  }
  if (obj !== null && typeof obj === "object") {
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
      collectLeafEntries(v, prefix ? `${prefix}.${k}` : k)
    );
  }
  return [{ key: prefix, value: obj }];
}

const originalAdminSegment = process.env.ADMIN_PATH_SEGMENT;

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
  if (originalAdminSegment === undefined) {
    delete process.env.ADMIN_PATH_SEGMENT;
  } else {
    process.env.ADMIN_PATH_SEGMENT = originalAdminSegment;
  }
});

describe("EN/FR message catalog completeness and mandatory terminology", () => {
  it("contains identical keys and non-empty string values in both English and French catalogs", () => {
    const enLeaves = collectLeafEntries(EN_MESSAGES);
    const frLeaves = collectLeafEntries(FR_MESSAGES);

    const enKeys = enLeaves.map((e) => e.key).sort();
    const frKeys = frLeaves.map((e) => e.key).sort();

    expect(frKeys).toEqual(enKeys);
    expect(enKeys.length).toBeGreaterThan(100);

    for (const entry of enLeaves) {
      expect(
        typeof entry.value === "string" && entry.value.trim().length > 0,
        `EN key "${entry.key}" must be a non-empty string`
      ).toBe(true);
    }

    for (const entry of frLeaves) {
      expect(
        typeof entry.value === "string" && entry.value.trim().length > 0,
        `FR key "${entry.key}" must be a non-empty string`
      ).toBe(true);
    }
  });

  it("uses every required French label and the exact French homepage chat copy", () => {
    expect(FR_MESSAGES.nav.sendAnItem).toBe("Envoyer un colis");
    expect(FR_MESSAGES.nav.forTravelers).toBe("Pour les voyageurs");
    expect(FR_MESSAGES.home.traveler.cta).toBe(
      "Proposer de la place dans ma valise"
    );
    expect(FR_MESSAGES.nav.exchangeRmb).toBe("Échanger des yuans");
    expect(FR_MESSAGES.nav.signIn).toBe("Se connecter");

    expect(FR_MESSAGES.home.exchange.iHave).toBe("J’ai");
    expect(FR_MESSAGES.home.exchange.iWant).toBe("Je souhaite recevoir");
    expect(FR_MESSAGES.home.exchange.amountIHave).toBe(
      "Montant dont je dispose"
    );
    expect(FR_MESSAGES.home.exchange.amountIWant).toBe("Montant souhaité");
    expect(FR_MESSAGES.home.exchange.cta).toBe("Demander mon taux de change");
    expect(FR_MESSAGES.home.exchange.supportingLine).toBe(
      "Sans inscription. Nous faisons notre possible pour vous répondre en 5 à 10 minutes."
    );

    expect(FR_MESSAGES.exchangePage.iHave).toBe("J’ai");
    expect(FR_MESSAGES.exchangePage.iWant).toBe("Je souhaite recevoir");
    expect(FR_MESSAGES.exchangePage.amountIHave).toBe(
      "Montant dont je dispose"
    );
    expect(FR_MESSAGES.exchangePage.amountIWant).toBe("Montant souhaité");
    expect(FR_MESSAGES.exchangePage.submitButton).toBe(
      "Demander mon taux de change"
    );
    expect(FR_MESSAGES.exchangePage.supportingLine).toBe(
      "Sans inscription. Nous faisons notre possible pour vous répondre en 5 à 10 minutes."
    );

    expect(FR_MESSAGES.home.conversation.messages).toEqual([
      "Salut, il reste quelques kilos sur un vol Shanghai–Paris ?",
      "Oui, quelqu’un part dans trois jours. Tu veux envoyer quoi ?",
      "Juste une veste pour mon frère. Elle pèse environ un kilo.",
      "Ça marche. Je vérifie s’il reste de la place et je te redis pour le prix.",
    ]);
  });
});

describe("Locale routing helpers, decimal parsing, and dynamic ISO localization", () => {
  it("parses French decimal commas and English decimals accurately without dropping decimals", async () => {
    const {
      formatEditableDecimalForLocale,
      formatLocalizedCurrencyAmount,
      parseLocalizedPositiveDecimal,
    } = await import("@/lib/i18n/config");
    const { normalizeExactMonetaryDecimal } = await import(
      "@/lib/domain/format"
    );
    const { currencyExchangeCreateSchema } = await import(
      "@/lib/validation/schemas"
    );

    expect(parseLocalizedPositiveDecimal("125,50")).toBe("125.50");
    expect(parseLocalizedPositiveDecimal("125,5")).toBe("125.5");
    expect(parseLocalizedPositiveDecimal("0,50")).toBe("0.50");
    expect(parseLocalizedPositiveDecimal("1 250,50")).toBe("1250.50");
    expect(parseLocalizedPositiveDecimal("1\u00A0250,50")).toBe("1250.50");
    expect(parseLocalizedPositiveDecimal("1.250,50")).toBe("1250.50");
    expect(parseLocalizedPositiveDecimal("1,250.50")).toBe("1250.50");
    expect(parseLocalizedPositiveDecimal("7,000")).toBe("7000");
    expect(parseLocalizedPositiveDecimal("125.50")).toBe("125.50");

    // Reject zero, negative, malformed, or >2-decimal values
    expect(parseLocalizedPositiveDecimal("")).toBe("");
    expect(parseLocalizedPositiveDecimal("0")).toBe("");
    expect(parseLocalizedPositiveDecimal("0,00")).toBe("");
    expect(parseLocalizedPositiveDecimal("-125,50")).toBe("");
    expect(parseLocalizedPositiveDecimal("125.555")).toBe("");
    expect(parseLocalizedPositiveDecimal("0,555")).toBe("");
    expect(parseLocalizedPositiveDecimal("125,5000")).toBe("");
    expect(parseLocalizedPositiveDecimal("abc")).toBe("");

    expect(normalizeExactMonetaryDecimal("125,50")).toBe("125.50");
    expect(formatEditableDecimalForLocale("125.50", "fr")).toBe("125,50");
    expect(formatEditableDecimalForLocale("125,50", "en")).toBe("125.50");
    expect(formatLocalizedCurrencyAmount("1250.50", "MAD", "en")).toBe(
      "1,250.5 MAD"
    );
    expect(formatLocalizedCurrencyAmount("1250.50", "MAD", "fr")).toBe(
      "1\u202F250,5 MAD"
    );

    const parsed = currencyExchangeCreateSchema.safeParse({
      sourceCurrencyCode: "MAD",
      targetCurrencyCode: "CNY",
      amountSide: "have",
      amountOffered: "125,50",
      wechatId: "wx_user",
      whatsappCode: "+33",
      whatsappNumber: "612345678",
      phoneSameAsWhatsapp: true,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.amountOffered).toBe("125.50");
    }
  });

  it("localizes country and currency display names dynamically from stable ISO codes", async () => {
    const { localizeCountryName, localizeCurrencyOption } = await import(
      "@/lib/i18n/config"
    );

    expect(localizeCountryName("CN", "China", "fr")).toBe("Chine");
    expect(localizeCountryName("MA", "Morocco", "fr")).toBe("Maroc");
    expect(localizeCountryName("JP", "Japan", "fr")).toBe("Japon");
    expect(localizeCountryName("DZ", "Algeria", "fr")).toBe("Algérie");
    expect(localizeCountryName("CN", "China", "en")).toBe("China");

    const cnyFr = localizeCurrencyOption(
      {
        code: "CNY",
        name: "Chinese yuan",
        shortLabel: "RMB",
        displayLabel: "Chinese yuan (RMB)",
      },
      "fr"
    );
    expect(cnyFr.displayLabel).toBe("Yuan chinois (RMB)");
    expect(cnyFr.shortLabel).toBe("RMB");

    const madFr = localizeCurrencyOption(
      {
        code: "MAD",
        name: "Moroccan dirham",
        shortLabel: "MAD",
        displayLabel: "Moroccan dirham (MAD)",
      },
      "fr"
    );
    expect(madFr.displayLabel).toContain("(MAD)");
    expect(madFr.name.toLowerCase()).toContain("marocain");

    const jpyFr = localizeCurrencyOption(
      {
        code: "JPY",
        name: "Japanese Yen",
        shortLabel: "JPY",
        displayLabel: "Japanese Yen (JPY)",
      },
      "fr"
    );
    expect(jpyFr.displayLabel).toContain("(JPY)");
    expect(jpyFr.name.toLowerCase()).toContain("japonais");
  });

  it("preserves safe anchors and query params on language switch while stripping sensitive params and excluding private routes", async () => {
    const { buildLocaleSwitchHref, localizePublicPath } = await import(
      "@/lib/i18n/config"
    );

    expect(
      buildLocaleSwitchHref({
        pathname: "/send-an-item",
        hash: "#check-route",
        targetLocale: "fr",
      })
    ).toBe("/fr/send-an-item#check-route");

    expect(
      buildLocaleSwitchHref({
        pathname: "/fr/currency-exchange",
        search:
          "?from=MAD&to=CNY&side=want&amount=125,50&wechat=secret_wx&phone=12345678&otp=123456",
        targetLocale: "en",
      })
    ).toBe("/currency-exchange?from=MAD&to=CNY&side=want&amount=125.50");

    // Unknown or private routes fall back cleanly to localized homepage and never leak private paths
    expect(
      buildLocaleSwitchHref({
        pathname: "/cn9f8e7d6c5b4a3210fedcba9876543210/requests",
        targetLocale: "fr",
      })
    ).toBe("/fr");

    expect(localizePublicPath("/customer/apply?from=CN&to=FR", "fr")).toBe(
      "/customer/apply?from=CN&to=FR"
    );
    expect(localizePublicPath("/auth/register?role=customer", "fr")).toBe(
      "/fr/auth/register?role=customer"
    );
  });
});

describe("Proxy locale behavior alongside private admin portal", () => {
  it("honors saved French preference on bare /, serves direct links in their URL language, and keeps /admin and unknown /fr/* cleanly separated", async () => {
    vi.resetModules();
    const TEST_ADMIN_SEGMENT = "cn9f8e7d6c5b4a3210fedcba9876543210";
    process.env.ADMIN_PATH_SEGMENT = TEST_ADMIN_SEGMENT;

    vi.doMock("@/lib/auth/session", () => ({
      verifyActiveAdminFromCookieHeader: vi.fn(async () => false),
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
    const { isValidAdminPathSegment } = await import("@/lib/config/admin-path");

    // "fr" is reserved and can never be configured as ADMIN_PATH_SEGMENT
    expect(isValidAdminPathSegment("fr")).toBe(false);

    // 1. First visit to / (no cookie) opens English without redirect
    const firstHome = await proxy(new NextRequest("http://localhost:3000/"));
    expect(firstHome.headers.get("location")).toBeNull();
    expect(firstHome.headers.get("vary")).toContain("Cookie");

    // 2. Later visit to bare / with cnp_locale=fr redirects to /fr
    const frHomeRedirect = await proxy(
      new NextRequest("http://localhost:3000/", {
        headers: { cookie: "cnp_locale=fr" },
      })
    );
    expect(frHomeRedirect.status).toBe(307);
    expect(frHomeRedirect.headers.get("location")).toBe(
      "http://localhost:3000/fr"
    );

    // 3. Switching back to English sets cnp_locale=en -> / serves English immediately (no loop)
    const backToEn = await proxy(
      new NextRequest("http://localhost:3000/", {
        headers: { cookie: "cnp_locale=en" },
      })
    );
    expect(backToEn.headers.get("location")).toBeNull();

    // 4. Visitor with English preference opening direct /fr/for-travelers sees French immediately
    const directFr = await proxy(
      new NextRequest("http://localhost:3000/fr/for-travelers", {
        headers: { cookie: "cnp_locale=en" },
      })
    );
    expect(directFr.headers.get("location")).toBeNull();
    expect(directFr.headers.get("x-middleware-rewrite")).toBeNull();

    // 5. Visitor with French preference opening direct /send-an-item sees English immediately
    const directEn = await proxy(
      new NextRequest("http://localhost:3000/send-an-item", {
        headers: { cookie: "cnp_locale=fr" },
      })
    );
    expect(directEn.headers.get("location")).toBeNull();
    expect(directEn.headers.get("x-middleware-rewrite")).toBeNull();

    // 6. Unknown /fr/* route rewrites to prerendered French 404 with private no-store headers (not [portal])
    const unknownFr = await proxy(
      new NextRequest("http://localhost:3000/fr/does-not-exist")
    );
    expect(unknownFr.headers.get("location")).toBeNull();
    expect(unknownFr.headers.get("x-middleware-rewrite")).toContain(
      "/fr/_cnp_fr_404"
    );
    expect(unknownFr.headers.get("x-robots-tag")).toBe("noindex, nofollow");

    // 7. Retired /admin still rewrites to ordinary 404
    const oldAdmin = await proxy(
      new NextRequest("http://localhost:3000/admin")
    );
    expect(oldAdmin.headers.get("x-middleware-rewrite")).toContain(
      "/_cnp_not_found/404"
    );
  });
});

describe("Localized SEO metadata, hreflang, sitemap, and French SSR rendering", () => {
  it("emits localized canonicals, hreflang alternates, and bilingual public-only sitemap", async () => {
    const { createPublicPageMetadata } = await import("@/lib/config/site");
    const { buildSitemapEntries } = await import("@/app/sitemap");

    const frMeta = createPublicPageMetadata({
      title: FR_MESSAGES.seo.currencyExchange.title,
      description: FR_MESSAGES.seo.currencyExchange.description,
      pathname: "/currency-exchange",
      locale: "fr",
      env: { NEXT_PUBLIC_SITE_URL: "https://cnpassengers.example" },
    });

    expect(frMeta.alternates?.canonical).toBe(
      "https://cnpassengers.example/fr/currency-exchange"
    );
    expect(frMeta.alternates?.languages).toEqual({
      en: "https://cnpassengers.example/currency-exchange",
      fr: "https://cnpassengers.example/fr/currency-exchange",
      "x-default": "https://cnpassengers.example/currency-exchange",
    });

    const entries = buildSitemapEntries("https://cnpassengers.example");
    expect(entries).toHaveLength(10);
    const urls = entries.map((e) => e.url);
    expect(urls).toContain("https://cnpassengers.example/");
    expect(urls).toContain("https://cnpassengers.example/fr");
    expect(urls).toContain("https://cnpassengers.example/fr/currency-exchange");
    expect(urls.some((u) => u.includes("/auth"))).toBe(false);
    expect(urls.some((u) => u.includes("/admin"))).toBe(false);
    expect(urls.some((u) => u.includes("/onboarding"))).toBe(false);
  });

  it("renders French homepage conversation, booking bar, switcher, and exchange form copy cleanly in SSR", async () => {
    vi.resetModules();
    vi.doMock("next/navigation", () => ({
      usePathname: () => "/fr",
      useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
    }));

    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { PublicHeader } = await import("@/components/PublicHeader");
    const { HeroConversation } = await import("@/components/HeroConversation");
    const { HomepageExchangeBandView } = await import(
      "@/components/HomepageExchangeSection"
    );
    const { CurrencyExchangeForm } = await import(
      "@/components/CurrencyExchangeForm"
    );

    const headerHtml = renderToStaticMarkup(
      React.createElement(PublicHeader, { locale: "fr" })
    );
    expect(headerHtml).toContain("Envoyer un colis");
    expect(headerHtml).toContain("Pour les voyageurs");
    expect(headerHtml).toContain("Échanger des yuans");
    expect(headerHtml).toContain("Se connecter");
    expect(headerHtml).toContain('aria-label="English"');
    expect(headerHtml).toContain('aria-label="Français"');

    const chatHtml = renderToStaticMarkup(
      React.createElement(HeroConversation, { locale: "fr" })
    );
    expect(chatHtml).toContain(
      "Salut, il reste quelques kilos sur un vol Shanghai–Paris ?"
    );
    expect(chatHtml).toContain(
      "Oui, quelqu’un part dans trois jours. Tu veux envoyer quoi ?"
    );
    expect(chatHtml).toContain(
      "Juste une veste pour mon frère. Elle pèse environ un kilo."
    );
    expect(chatHtml).toContain(
      "Ça marche. Je vérifie s’il reste de la place et je te redis pour le prix."
    );

    const exchangeBandHtml = renderToStaticMarkup(
      React.createElement(HomepageExchangeBandView, {
        locale: "fr",
        partnerCurrencies: [
          {
            code: "MAD",
            name: "Moroccan dirham",
            shortLabel: "MAD",
            displayLabel: "Moroccan dirham (MAD)",
          },
        ],
      })
    );
    expect(exchangeBandHtml).toContain("J’ai");
    expect(exchangeBandHtml).toContain("Je souhaite recevoir");
    expect(exchangeBandHtml).toContain("Montant dont je dispose");
    expect(exchangeBandHtml).toContain("Montant souhaité");
    expect(exchangeBandHtml).toContain("Demander mon taux de change");
    expect(exchangeBandHtml).toContain(
      "Sans inscription. Nous faisons notre possible pour vous répondre en 5 à 10 minutes."
    );
    expect(exchangeBandHtml).toContain("Yuan chinois (RMB)");

    const exchangeFormHtml = renderToStaticMarkup(
      React.createElement(CurrencyExchangeForm, {
        locale: "fr",
        partnerCurrencies: [
          {
            code: "MAD",
            name: "Moroccan dirham",
            shortLabel: "MAD",
            displayLabel: "Moroccan dirham (MAD)",
          },
        ],
        initialSourceCode: "MAD",
        initialTargetCode: "CNY",
        initialAmountSide: "have",
        initialAmount: "125.50",
      })
    );
    expect(exchangeFormHtml).toContain("Montant dont je dispose (MAD)");
    expect(exchangeFormHtml).toContain("Montant souhaité (RMB)");
    expect(exchangeFormHtml).toContain('value="125,50"');
    expect(exchangeFormHtml).toContain("Demander mon taux de change");
  });
});
