import { describe, expect, it, vi } from "vitest";
import {
  BASE_RMB_OPTION,
  computeTargetOnSourceChange,
  type ExchangeCurrencyOption,
  getTargetCurrencyOptions,
  resolveActiveAmountCurrency,
  shouldClearAmountOnCurrencyChange,
} from "@/components/CurrencyExchangeForm";
import type { Currency, CurrencyExchangeRequest } from "@/db/schema";
import {
  createExchangeRequest,
  resolveExchangeAmountSide,
  updateExchangeRequestAdmin,
  validateExchangePair,
} from "@/lib/domain/exchange";
import {
  formatExactCurrencyAmount,
  formatExchangeSideSummary,
  normalizeExactMonetaryDecimal,
} from "@/lib/domain/format";
import { checkRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { currencyExchangeCreateSchema } from "@/lib/validation/schemas";

const NOW = new Date("2026-12-04T12:00:00Z");

function makeCurrency(
  code: string,
  name: string,
  opts?: { isBase?: boolean; enabled?: boolean; shortLabel?: string }
): Currency {
  const shortLabel = opts?.shortLabel ?? (code === "CNY" ? "RMB" : code);
  return {
    code,
    name,
    shortLabel,
    displayLabel: `${name} (${shortLabel})`,
    isBase: opts?.isBase ?? false,
    enabled: opts?.enabled ?? false,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

describe("Shared currency exchange validation (RMB on exactly one side)", () => {
  const catalog: Currency[] = [
    makeCurrency("CNY", "Chinese yuan", {
      isBase: true,
      enabled: true,
      shortLabel: "RMB",
    }),
    makeCurrency("MAD", "Moroccan dirham", { enabled: true }),
    makeCurrency("EUR", "Euro", { enabled: true }),
    makeCurrency("GBP", "British pound", { enabled: false }),
  ];

  it("accepts enabled partner MAD -> CNY and CNY -> MAD", () => {
    const madToCny = validateExchangePair({
      sourceInput: "MAD",
      targetInput: "CNY",
      currenciesList: catalog,
    });
    expect(madToCny.ok).toBe(true);

    const cnyToMad = validateExchangePair({
      sourceInput: "CNY",
      targetInput: "MAD",
      currenciesList: catalog,
    });
    expect(cnyToMad.ok).toBe(true);

    const rmbAlias = validateExchangePair({
      sourceInput: "MAD",
      targetInput: "RMB",
      currenciesList: catalog,
    });
    expect(rmbAlias.ok).toBe(true);
    if (rmbAlias.ok) {
      expect(rmbAlias.target.code).toBe("CNY");
    }
  });

  it("rejects partner-to-partner (MAD -> EUR) even when both are enabled", () => {
    const res = validateExchangePair({
      sourceInput: "MAD",
      targetInput: "EUR",
      currenciesList: catalog,
    });
    expect(res.ok).toBe(false);
  });

  it("rejects RMB-to-RMB and identical partner currencies", () => {
    const cnyCny = validateExchangePair({
      sourceInput: "CNY",
      targetInput: "CNY",
      currenciesList: catalog,
    });
    expect(cnyCny.ok).toBe(false);

    const madMad = validateExchangePair({
      sourceInput: "MAD",
      targetInput: "MAD",
      currenciesList: catalog,
    });
    expect(madMad.ok).toBe(false);
  });

  it("rejects disabled or unknown currencies", () => {
    const disabledRes = validateExchangePair({
      sourceInput: "GBP",
      targetInput: "CNY",
      currenciesList: catalog,
    });
    expect(disabledRes.ok).toBe(false);

    const unknownRes = validateExchangePair({
      sourceInput: "ZZZ",
      targetInput: "CNY",
      currenciesList: catalog,
    });
    expect(unknownRes.ok).toBe(false);
  });

  it("rejects all pairs when no partner currency is enabled", () => {
    const cnyOnly = [
      makeCurrency("CNY", "Chinese yuan", {
        isBase: true,
        enabled: true,
        shortLabel: "RMB",
      }),
      makeCurrency("MAD", "Moroccan dirham", { enabled: false }),
    ];

    const res = validateExchangePair({
      sourceInput: "MAD",
      targetInput: "CNY",
      currenciesList: cnyOnly,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.toLowerCase()).toContain("temporarily unavailable");
    }
  });
});

describe("Guest form direction helpers", () => {
  const partners: ExchangeCurrencyOption[] = [
    {
      code: "MAD",
      name: "Moroccan dirham",
      shortLabel: "MAD",
      displayLabel: "Moroccan dirham (MAD)",
    },
    {
      code: "USD",
      name: "US dollar",
      shortLabel: "USD",
      displayLabel: "US dollar (USD)",
    },
  ];

  it("auto-selects CNY (RMB) when visitor selects MAD or another partner", () => {
    expect(computeTargetOnSourceChange("MAD", "", partners)).toBe("CNY");
    expect(computeTargetOnSourceChange("USD", "CNY", partners)).toBe("CNY");
    expect(getTargetCurrencyOptions("MAD", BASE_RMB_OPTION, partners)).toEqual([
      BASE_RMB_OPTION,
    ]);
  });

  it("clears incompatible CNY target when switching source to CNY (RMB)", () => {
    expect(computeTargetOnSourceChange("CNY", "CNY", partners)).toBe("");
    expect(computeTargetOnSourceChange("CNY", "MAD", partners)).toBe("MAD");
    expect(getTargetCurrencyOptions("CNY", BASE_RMB_OPTION, partners)).toEqual(
      partners
    );
  });

  it("tracks active amount currency for both have/want options in MAD -> RMB and RMB -> MAD and clears amount only when its currency changes", () => {
    // MAD -> RMB: "Amount you have (MAD)" vs "Amount you want (RMB)"
    expect(
      resolveActiveAmountCurrency({
        sourceCode: "MAD",
        targetCode: "CNY",
        amountSide: "have",
        base: BASE_RMB_OPTION,
        partners,
      })?.shortLabel
    ).toBe("MAD");
    expect(
      resolveActiveAmountCurrency({
        sourceCode: "MAD",
        targetCode: "CNY",
        amountSide: "want",
        base: BASE_RMB_OPTION,
        partners,
      })?.shortLabel
    ).toBe("RMB");

    // RMB -> MAD: "Amount you have (RMB)" vs "Amount you want (MAD)"
    expect(
      resolveActiveAmountCurrency({
        sourceCode: "CNY",
        targetCode: "MAD",
        amountSide: "have",
        base: BASE_RMB_OPTION,
        partners,
      })?.shortLabel
    ).toBe("RMB");
    expect(
      resolveActiveAmountCurrency({
        sourceCode: "CNY",
        targetCode: "MAD",
        amountSide: "want",
        base: BASE_RMB_OPTION,
        partners,
      })?.shortLabel
    ).toBe("MAD");

    // Switching MAD ("have") -> RMB ("want") clears 1,000 MAD so it cannot become 1,000 RMB
    expect(shouldClearAmountOnCurrencyChange("MAD", "CNY")).toBe(true);
    // Switching RMB ("have") -> MAD ("want") clears amount
    expect(shouldClearAmountOnCurrencyChange("CNY", "MAD")).toBe(true);
    // Keeping the same active currency (e.g. MAD -> RMB "want" changed to USD -> RMB "want") preserves entered RMB amount
    expect(shouldClearAmountOnCurrencyChange("CNY", "CNY")).toBe(false);
    // Entering from empty initial state does not treat empty as previous currency
    expect(shouldClearAmountOnCurrencyChange("", "MAD")).toBe(false);
  });
});

describe("Amount side display formatting and server currency derivation", () => {
  it("formats Has/Wants summaries cleanly for all 4 direction x side combinations and defaults omitted side to have", () => {
    expect(
      formatExchangeSideSummary({
        amountOffered: "1000.00",
        amountSide: "have",
        sourceShortLabel: "MAD",
        targetShortLabel: "RMB",
      }).headline
    ).toBe("Has 1,000 MAD · Wants RMB");

    expect(
      formatExchangeSideSummary({
        amountOffered: "5000.00",
        amountSide: "want",
        sourceShortLabel: "MAD",
        targetShortLabel: "RMB",
      }).headline
    ).toBe("Wants 5,000 RMB · Pays in MAD");

    expect(
      formatExchangeSideSummary({
        amountOffered: "5000.00",
        amountSide: "have",
        sourceShortLabel: "RMB",
        targetShortLabel: "MAD",
      }).headline
    ).toBe("Has 5,000 RMB · Wants MAD");

    expect(
      formatExchangeSideSummary({
        amountOffered: "1000.00",
        amountSide: "want",
        sourceShortLabel: "RMB",
        targetShortLabel: "MAD",
      }).headline
    ).toBe("Wants 1,000 MAD · Pays in RMB");

    // Legacy record without amountSide defaults to "have"
    expect(
      formatExchangeSideSummary({
        amountOffered: "2500.00",
        amountSide: null,
        sourceShortLabel: "MAD",
        targetShortLabel: "RMB",
      }).headline
    ).toBe("Has 2,500 MAD · Wants RMB");
  });

  it("derives amount currency strictly from amountSide and validated pair", () => {
    const mad = makeCurrency("MAD", "Moroccan dirham", { enabled: true });
    const cny = makeCurrency("CNY", "Chinese yuan", {
      isBase: true,
      enabled: true,
      shortLabel: "RMB",
    });

    const madToRmbWant = resolveExchangeAmountSide(
      { source: mad, target: cny },
      "want"
    );
    expect(madToRmbWant.amountSide).toBe("want");
    expect(madToRmbWant.amountCurrency.code).toBe("CNY");

    const rmbToMadWant = resolveExchangeAmountSide(
      { source: cny, target: mad },
      "want"
    );
    expect(rmbToMadWant.amountSide).toBe("want");
    expect(rmbToMadWant.amountCurrency.code).toBe("MAD");
  });
});

describe("Exact monetary decimals and guest form schema", () => {
  it("normalizes exact amounts without floating-point drift", () => {
    expect(normalizeExactMonetaryDecimal("1000")).toBe("1000.00");
    expect(normalizeExactMonetaryDecimal("1,250.5")).toBe("1250.50");
    expect(normalizeExactMonetaryDecimal("999999999999.99")).toBe(
      "999999999999.99"
    );
    expect(formatExactCurrencyAmount("1000.00", "MAD")).toBe("1,000 MAD");
    expect(formatExactCurrencyAmount("1250.50", "RMB")).toBe("1,250.5 RMB");

    expect(() => normalizeExactMonetaryDecimal("0")).toThrow();
    expect(() => normalizeExactMonetaryDecimal("0.00")).toThrow();
    expect(() => normalizeExactMonetaryDecimal("-10")).toThrow();
    expect(() => normalizeExactMonetaryDecimal("12.345")).toThrow();
    expect(() => normalizeExactMonetaryDecimal("abc")).toThrow();
  });

  it("validates Same-as-WhatsApp phone handling", () => {
    const validSame = currencyExchangeCreateSchema.safeParse({
      sourceCurrencyCode: "MAD",
      targetCurrencyCode: "CNY",
      amountOffered: "1000",
      wechatId: "ali_casa",
      whatsappCode: "+212",
      whatsappNumber: "612345678",
      phoneSameAsWhatsapp: true,
    });
    expect(validSame.success).toBe(true);

    const missingCustomPhone = currencyExchangeCreateSchema.safeParse({
      sourceCurrencyCode: "MAD",
      targetCurrencyCode: "CNY",
      amountOffered: "1000",
      wechatId: "ali_casa",
      whatsappCode: "+212",
      whatsappNumber: "612345678",
      phoneSameAsWhatsapp: false,
      phoneCode: "+86",
      phoneNumber: "",
    });
    expect(missingCustomPhone.success).toBe(false);
  });
});

describe("Public submission domain persistence, idempotency, and admin workflow (mocked DB)", () => {
  it("creates FX-0001 and reuses WhatsApp number when phoneSameAsWhatsapp is true", async () => {
    const currenciesRows: Currency[] = [
      makeCurrency("CNY", "Chinese yuan", {
        isBase: true,
        enabled: true,
        shortLabel: "RMB",
      }),
      makeCurrency("MAD", "Moroccan dirham", { enabled: true }),
    ];

    const insertedValues: Record<string, unknown>[] = [];

    const mockTx = {
      select: vi.fn(() => ({
        from: () => ({
          where: () => ({
            limit: async () => [],
          }),
          orderBy: async () => currenciesRows,
        }),
      })),
      execute: vi.fn(async () => ({ rows: [{ seq_val: "1" }] })),
      insert: vi.fn(() => ({
        values: (vals: Record<string, unknown>) => {
          insertedValues.push(vals);
          return {
            returning: async () => [
              {
                id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
                ...vals,
              } satisfies Partial<CurrencyExchangeRequest>,
            ],
          };
        },
      })),
    };

    const mockDb = {
      transaction: async (fn: (tx: typeof mockTx) => Promise<unknown>) =>
        fn(mockTx),
    } as unknown as Parameters<typeof createExchangeRequest>[0];

    const summary = await createExchangeRequest(mockDb, {
      sourceCurrencyCode: "MAD",
      targetCurrencyCode: "CNY",
      amountOffered: "1000",
      wechatId: "wx_guest",
      whatsappCode: "+212",
      whatsappNumber: "0612345678",
      phoneSameAsWhatsapp: true,
      idempotencyKey: "11111111-1111-4111-8111-111111111111",
    });

    expect(summary.referenceCode).toBe("FX-0001");
    expect(summary.amountOffered).toBe("1000.00");
    expect(summary.amountSide).toBe("have");
    expect(summary.amountCurrencyCode).toBe("MAD");
    expect(summary.amountShortLabel).toBe("MAD");
    expect(summary.sourceCurrencyCode).toBe("MAD");
    expect(summary.targetCurrencyCode).toBe("CNY");
    expect(summary.targetShortLabel).toBe("RMB");
    expect(insertedValues[0]?.amountSide).toBe("have");
    expect(insertedValues[0]?.amountCurrencyCode).toBe("MAD");
    expect(insertedValues[0]?.whatsappE164).toBe("+212612345678");
    expect(insertedValues[0]?.phoneE164).toBe("+212612345678");
  });

  it("derives target currency on the server for Amount you want in both MAD -> RMB and RMB -> MAD", async () => {
    const currenciesRows: Currency[] = [
      makeCurrency("CNY", "Chinese yuan", {
        isBase: true,
        enabled: true,
        shortLabel: "RMB",
      }),
      makeCurrency("MAD", "Moroccan dirham", { enabled: true }),
    ];

    let seq = 10;
    const insertedValues: Record<string, unknown>[] = [];
    const mockTx = {
      select: vi.fn(() => ({
        from: () => ({
          where: () => ({
            limit: async () => [],
          }),
          orderBy: async () => currenciesRows,
        }),
      })),
      execute: vi.fn(async () => ({ rows: [{ seq_val: String(++seq) }] })),
      insert: vi.fn(() => ({
        values: (vals: Record<string, unknown>) => {
          insertedValues.push(vals);
          return {
            returning: async () => [
              {
                id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
                ...vals,
              } satisfies Partial<CurrencyExchangeRequest>,
            ],
          };
        },
      })),
    };
    const mockDb = {
      transaction: async (fn: (tx: typeof mockTx) => Promise<unknown>) =>
        fn(mockTx),
    } as unknown as Parameters<typeof createExchangeRequest>[0];

    // 1. MAD -> RMB with Amount you want (RMB) = 5000
    const madToRmbWant = await createExchangeRequest(mockDb, {
      sourceCurrencyCode: "MAD",
      targetCurrencyCode: "CNY",
      amountSide: "want",
      amountOffered: "5000",
      wechatId: "wx_want_rmb",
      whatsappCode: "+212",
      whatsappNumber: "612345678",
      phoneSameAsWhatsapp: true,
    });

    expect(madToRmbWant.amountSide).toBe("want");
    expect(madToRmbWant.amountCurrencyCode).toBe("CNY");
    expect(madToRmbWant.amountShortLabel).toBe("RMB");
    expect(formatExchangeSideSummary(madToRmbWant).headline).toBe(
      "Wants 5,000 RMB · Pays in MAD"
    );

    // 2. RMB -> MAD with Amount you want (MAD) = 1000
    const rmbToMadWant = await createExchangeRequest(mockDb, {
      sourceCurrencyCode: "CNY",
      targetCurrencyCode: "MAD",
      amountSide: "want",
      amountOffered: "1000",
      wechatId: "wx_want_mad",
      whatsappCode: "+86",
      whatsappNumber: "13800138000",
      phoneSameAsWhatsapp: true,
    });

    expect(rmbToMadWant.amountSide).toBe("want");
    expect(rmbToMadWant.amountCurrencyCode).toBe("MAD");
    expect(rmbToMadWant.amountShortLabel).toBe("MAD");
    expect(formatExchangeSideSummary(rmbToMadWant).headline).toBe(
      "Wants 1,000 MAD · Pays in RMB"
    );

    // 3. RMB -> MAD with Amount you have (RMB) = 5000
    const rmbToMadHave = await createExchangeRequest(mockDb, {
      sourceCurrencyCode: "CNY",
      targetCurrencyCode: "MAD",
      amountSide: "have",
      amountOffered: "5000",
      wechatId: "wx_have_rmb",
      whatsappCode: "+86",
      whatsappNumber: "13800138000",
      phoneSameAsWhatsapp: true,
    });

    expect(rmbToMadHave.amountSide).toBe("have");
    expect(rmbToMadHave.amountCurrencyCode).toBe("CNY");
    expect(rmbToMadHave.amountShortLabel).toBe("RMB");
    expect(formatExchangeSideSummary(rmbToMadHave).headline).toBe(
      "Has 5,000 RMB · Wants MAD"
    );
  });

  it("prevents duplicate submission when the same idempotencyKey is retried", async () => {
    const existingRow: CurrencyExchangeRequest = {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      referenceCode: "FX-0007",
      idempotencyKey: "22222222-2222-4222-8222-222222222222",
      sourceCurrencyCode: "MAD",
      sourceCurrencyLabel: "Moroccan dirham (MAD)",
      sourceShortLabel: "MAD",
      targetCurrencyCode: "CNY",
      targetCurrencyLabel: "Chinese yuan (RMB)",
      targetShortLabel: "RMB",
      amountOffered: "2500.00",
      amountSide: "have",
      amountCurrencyCode: "MAD",
      amountShortLabel: "MAD",
      wechatId: "wx_guest",
      whatsappCode: "+212",
      whatsappNumber: "612345678",
      whatsappE164: "+212612345678",
      phoneSameAsWhatsapp: true,
      phoneCode: "+212",
      phoneNumber: "612345678",
      phoneE164: "+212612345678",
      status: "New",
      firstContactedAt: null,
      adminNotes: "",
      createdAt: NOW,
      updatedAt: NOW,
    };

    const insertSpy = vi.fn();
    const mockTx = {
      select: vi.fn(() => ({
        from: () => ({
          where: () => ({
            limit: async () => [existingRow],
          }),
        }),
      })),
      insert: insertSpy,
    };

    const mockDb = {
      transaction: async (fn: (tx: typeof mockTx) => Promise<unknown>) =>
        fn(mockTx),
    } as unknown as Parameters<typeof createExchangeRequest>[0];

    const summary = await createExchangeRequest(mockDb, {
      sourceCurrencyCode: "MAD",
      targetCurrencyCode: "CNY",
      amountOffered: "2500",
      wechatId: "wx_guest",
      whatsappCode: "+212",
      whatsappNumber: "612345678",
      phoneSameAsWhatsapp: true,
      idempotencyKey: "22222222-2222-4222-8222-222222222222",
    });

    expect(summary.referenceCode).toBe("FX-0007");
    expect(insertSpy).not.toHaveBeenCalled();
  });

  it("records firstContactedAt automatically when Admin clicks Mark Contacted", async () => {
    const newRow: CurrencyExchangeRequest = {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      referenceCode: "FX-0002",
      idempotencyKey: null,
      sourceCurrencyCode: "CNY",
      sourceCurrencyLabel: "Chinese yuan (RMB)",
      sourceShortLabel: "RMB",
      targetCurrencyCode: "MAD",
      targetCurrencyLabel: "Moroccan dirham (MAD)",
      targetShortLabel: "MAD",
      amountOffered: "5000.00",
      amountSide: "have",
      amountCurrencyCode: "CNY",
      amountShortLabel: "RMB",
      wechatId: "wx_buyer",
      whatsappCode: "+86",
      whatsappNumber: "13800138000",
      whatsappE164: "+8613800138000",
      phoneSameAsWhatsapp: true,
      phoneCode: "+86",
      phoneNumber: "13800138000",
      phoneE164: "+8613800138000",
      status: "New",
      firstContactedAt: null,
      adminNotes: "",
      createdAt: NOW,
      updatedAt: NOW,
    };

    let updatedPayload: Record<string, unknown> = {};
    const mockTx = {
      execute: vi.fn(async () => ({ rows: [{ id: newRow.id }] })),
      select: vi.fn(() => ({
        from: () => ({
          where: () => ({
            limit: async () => [newRow],
          }),
        }),
      })),
      update: vi.fn(() => ({
        set: (vals: Record<string, unknown>) => {
          updatedPayload = vals;
          return {
            where: () => ({
              returning: async () => [{ ...newRow, ...vals }],
            }),
          };
        },
      })),
    };

    const mockDb = {
      transaction: async (fn: (tx: typeof mockTx) => Promise<unknown>) =>
        fn(mockTx),
    } as unknown as Parameters<typeof updateExchangeRequestAdmin>[0];

    const updated = await updateExchangeRequestAdmin(mockDb, newRow.id, {
      action: "mark_contacted",
    });

    expect(updated.status).toBe("Contacted");
    expect(updatedPayload.firstContactedAt).toBeInstanceOf(Date);
  });
});

describe("Rate limiting and admin-only privacy boundaries", () => {
  it("enforces IP rate limit cleanly", () => {
    const req = new Request("http://localhost/api/currency-exchange", {
      headers: { "x-forwarded-for": "203.0.113.42, 10.0.0.1" },
    });
    expect(getClientIp(req)).toBe("203.0.113.42");

    const key = `test-fx-${Date.now()}-${Math.random()}`;
    expect(checkRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed).toBe(
      true
    );
    expect(checkRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed).toBe(
      true
    );
    const blocked = checkRateLimit({ key, limit: 2, windowMs: 60_000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("has no public GET lookup on /api/currency-exchange and blocks non-admins on admin exchange/currency APIs", async () => {
    const publicRoute = await import("@/app/api/currency-exchange/route");
    expect("GET" in publicRoute).toBe(false);

    vi.resetModules();
    vi.doMock("@/lib/auth/session", () => ({
      requireApiRole: vi.fn(async (roles: string[]) => {
        expect(roles).toEqual(["admin"]);
        return {
          ok: false,
          response: new Response(
            JSON.stringify({
              error: "You do not have permission for this resource.",
            }),
            { status: 403 }
          ),
        };
      }),
    }));

    const adminListRoute = await import("@/app/api/admin/currency-exchange/route");
    const adminDetailRoute = await import(
      "@/app/api/admin/currency-exchange/[id]/route"
    );
    const adminCurrenciesRoute = await import("@/app/api/admin/currencies/route");
    const adminCurrencyPatchRoute = await import(
      "@/app/api/admin/currencies/[code]/route"
    );

    const res1 = await adminListRoute.GET(
      new Request("http://localhost/api/admin/currency-exchange")
    );
    expect(res1.status).toBe(403);

    const res2 = await adminDetailRoute.GET(
      new Request("http://localhost/api/admin/currency-exchange/abc"),
      { params: Promise.resolve({ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" }) }
    );
    expect(res2.status).toBe(403);

    const res3 = await adminDetailRoute.PATCH(
      new Request("http://localhost/api/admin/currency-exchange/abc", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_contacted" }),
      }),
      { params: Promise.resolve({ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" }) }
    );
    expect(res3.status).toBe(403);

    const res4 = await adminCurrenciesRoute.GET();
    expect(res4.status).toBe(403);

    const res5 = await adminCurrenciesRoute.POST(
      new Request("http://localhost/api/admin/currencies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "MAD", enabled: true }),
      })
    );
    expect(res5.status).toBe(403);

    const res6 = await adminCurrencyPatchRoute.PATCH(
      new Request("http://localhost/api/admin/currencies/MAD", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: true }),
      }),
      { params: Promise.resolve({ code: "MAD" }) }
    );
    expect(res6.status).toBe(403);

    vi.doUnmock("@/lib/auth/session");
  });
});
