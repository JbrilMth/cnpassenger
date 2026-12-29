import { asc, desc, eq, sql } from "drizzle-orm";
import type { Database } from "@/db";
import {
  currencies,
  currencyExchangeRequests,
  type Currency,
  type CurrencyExchangeRequest,
  type CurrencyExchangeStatus,
  type ExchangeAmountSide,
} from "@/db/schema";
import {
  BASE_CURRENCY_CODE,
  BASE_CURRENCY_SHORT,
} from "@/lib/constants/currencies";
import {
  buildE164,
  formatReference,
  normalizeCallingCode,
  normalizeExactMonetaryDecimal,
  normalizeLocalPhoneNumber,
} from "@/lib/domain/format";
import { DomainError } from "@/lib/domain/shipments";

type DbExecutor = Parameters<Parameters<Database["transaction"]>[0]>[0] | Database;

export type PureExchangeValidationResult =
  | {
      ok: true;
      source: Currency;
      target: Currency;
    }
  | {
      ok: false;
      error: string;
      fieldErrors: Record<string, string[]>;
    };

export function resolveCurrencyFromList(
  input: string,
  list: Currency[]
): Currency | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const upper = trimmed.toUpperCase();
  // Support "RMB" alias for CNY if sent directly to API, though forms submit "CNY"
  const lookupCode = upper === BASE_CURRENCY_SHORT ? BASE_CURRENCY_CODE : upper;
  return list.find((c) => c.code === lookupCode) ?? null;
}

export function validateExchangePair(params: {
  sourceInput: string;
  targetInput: string;
  currenciesList: Currency[];
}): PureExchangeValidationResult {
  const enabledPartners = params.currenciesList.filter(
    (c) => !c.isBase && c.code !== BASE_CURRENCY_CODE && c.enabled
  );

  if (enabledPartners.length === 0) {
    return {
      ok: false,
      error: "Currency exchange requests are temporarily unavailable.",
      fieldErrors: {
        targetCurrencyCode: [
          "No partner currencies are currently enabled for exchange.",
        ],
      },
    };
  }

  const source = resolveCurrencyFromList(
    params.sourceInput,
    params.currenciesList
  );
  const target = resolveCurrencyFromList(
    params.targetInput,
    params.currenciesList
  );

  if (!source) {
    return {
      ok: false,
      error: "Selected source currency is not supported.",
      fieldErrors: {
        sourceCurrencyCode: ["Select a supported currency."],
      },
    };
  }

  if (!source.enabled) {
    return {
      ok: false,
      error: `${source.displayLabel} is currently disabled.`,
      fieldErrors: {
        sourceCurrencyCode: [`${source.displayLabel} is currently disabled.`],
      },
    };
  }

  if (!target) {
    return {
      ok: false,
      error: "Selected target currency is not supported.",
      fieldErrors: {
        targetCurrencyCode: ["Select a supported currency."],
      },
    };
  }

  if (!target.enabled) {
    return {
      ok: false,
      error: `${target.displayLabel} is currently disabled.`,
      fieldErrors: {
        targetCurrencyCode: [`${target.displayLabel} is currently disabled.`],
      },
    };
  }

  if (source.code === target.code) {
    return {
      ok: false,
      error:
        "Source and target currencies cannot be the same. Exactly one side must be Chinese yuan (RMB).",
      fieldErrors: {
        targetCurrencyCode: [
          "Please select a different currency to receive.",
        ],
      },
    };
  }

  const sourceIsCny = source.code === BASE_CURRENCY_CODE;
  const targetIsCny = target.code === BASE_CURRENCY_CODE;

  if (sourceIsCny === targetIsCny) {
    return {
      ok: false,
      error:
        "Every exchange must have Chinese yuan (RMB) on one side and an enabled partner currency on the other.",
      fieldErrors: {
        targetCurrencyCode: [
          sourceIsCny
            ? "Choose an enabled partner currency to receive."
            : "Exchanges from partner currencies must receive Chinese yuan (RMB).",
        ],
      },
    };
  }

  return { ok: true, source, target };
}

export async function getActiveExchangeCurrencies(database: Database): Promise<{
  base: {
    code: string;
    name: string;
    shortLabel: string;
    displayLabel: string;
  };
  partners: Array<{
    code: string;
    name: string;
    shortLabel: string;
    displayLabel: string;
  }>;
}> {
  const rows = await database
    .select()
    .from(currencies)
    .where(eq(currencies.enabled, true))
    .orderBy(asc(currencies.name));

  const baseRow = rows.find((c) => c.isBase || c.code === BASE_CURRENCY_CODE);
  const partners = rows
    .filter((c) => !c.isBase && c.code !== BASE_CURRENCY_CODE)
    .map((c) => ({
      code: c.code,
      name: c.name,
      shortLabel: c.shortLabel,
      displayLabel: c.displayLabel,
    }));

  return {
    base: {
      code: BASE_CURRENCY_CODE,
      name: baseRow?.name ?? "Chinese yuan",
      shortLabel: baseRow?.shortLabel ?? "RMB",
      displayLabel: baseRow?.displayLabel ?? "Chinese yuan (RMB)",
    },
    partners,
  };
}

export function resolveExchangeAmountSide(
  pair: { source: Currency; target: Currency },
  amountSideInput?: ExchangeAmountSide | null
): {
  amountSide: ExchangeAmountSide;
  amountCurrency: Currency;
} {
  const amountSide: ExchangeAmountSide =
    amountSideInput === "want" ? "want" : "have";
  const amountCurrency =
    amountSide === "have" ? pair.source : pair.target;
  return { amountSide, amountCurrency };
}

export interface ExchangeSubmissionSummary {
  referenceCode: string;
  sourceCurrencyCode: string;
  sourceCurrencyLabel: string;
  sourceShortLabel: string;
  targetCurrencyCode: string;
  targetCurrencyLabel: string;
  targetShortLabel: string;
  amountOffered: string;
  amountSide: ExchangeAmountSide;
  amountCurrencyCode: string;
  amountShortLabel: string;
  createdAt: Date;
}

function toPublicSummary(
  row: CurrencyExchangeRequest
): ExchangeSubmissionSummary {
  const side: ExchangeAmountSide = row.amountSide === "want" ? "want" : "have";
  const fallbackShort =
    side === "have" ? row.sourceShortLabel : row.targetShortLabel;
  const fallbackCode =
    side === "have" ? row.sourceCurrencyCode : row.targetCurrencyCode;

  return {
    referenceCode: row.referenceCode,
    sourceCurrencyCode: row.sourceCurrencyCode,
    sourceCurrencyLabel: row.sourceCurrencyLabel,
    sourceShortLabel: row.sourceShortLabel,
    targetCurrencyCode: row.targetCurrencyCode,
    targetCurrencyLabel: row.targetCurrencyLabel,
    targetShortLabel: row.targetShortLabel,
    amountOffered: row.amountOffered,
    amountSide: side,
    amountCurrencyCode: row.amountCurrencyCode || fallbackCode,
    amountShortLabel: row.amountShortLabel || fallbackShort,
    createdAt: row.createdAt,
  };
}

async function nextFxReferenceCode(executor: DbExecutor): Promise<string> {
  const result = await executor.execute(
    sql`SELECT nextval('public.fx_ref_seq') AS seq_val`
  );
  const row = result.rows[0] as { seq_val?: string | number } | undefined;
  const seqVal = row?.seq_val;
  if (seqVal === undefined || seqVal === null) {
    throw new Error("Failed to allocate sequence value for fx_ref_seq");
  }
  return formatReference("FX", seqVal);
}

export async function createExchangeRequest(
  database: Database,
  input: {
    sourceCurrencyCode: string;
    targetCurrencyCode: string;
    amountSide?: ExchangeAmountSide;
    amountOffered: string | number;
    wechatId: string;
    whatsappCode: string;
    whatsappNumber: string;
    phoneSameAsWhatsapp: boolean;
    phoneCode?: string;
    phoneNumber?: string;
    idempotencyKey?: string;
  }
): Promise<ExchangeSubmissionSummary> {
  let normalizedAmount: string;
  try {
    normalizedAmount = normalizeExactMonetaryDecimal(input.amountOffered);
  } catch (err) {
    throw new DomainError(
      err instanceof Error ? err.message : "Invalid amount.",
      400,
      "INVALID_AMOUNT",
      { amountOffered: ["Enter a valid positive amount (up to 2 decimal places)."] }
    );
  }

  return database.transaction(async (tx) => {
    if (input.idempotencyKey) {
      const [existing] = await tx
        .select()
        .from(currencyExchangeRequests)
        .where(
          eq(currencyExchangeRequests.idempotencyKey, input.idempotencyKey)
        )
        .limit(1);
      if (existing) {
        const samePayload =
          existing.wechatId.toLowerCase() ===
            input.wechatId.trim().toLowerCase() &&
          existing.amountOffered === normalizedAmount;
        if (!samePayload) {
          throw new DomainError(
            "Submission conflict. Please refresh and try again.",
            409,
            "IDEMPOTENCY_CONFLICT"
          );
        }
        return toPublicSummary(existing);
      }
    }

    const list = await tx
      .select()
      .from(currencies)
      .orderBy(desc(currencies.isBase), asc(currencies.name));

    const pair = validateExchangePair({
      sourceInput: input.sourceCurrencyCode,
      targetInput: input.targetCurrencyCode,
      currenciesList: list,
    });

    if (!pair.ok) {
      throw new DomainError(
        pair.error,
        400,
        "INVALID_CURRENCY_PAIR",
        pair.fieldErrors
      );
    }

    const waCode = normalizeCallingCode(input.whatsappCode);
    const waNum = normalizeLocalPhoneNumber(input.whatsappNumber);
    const waE164 = buildE164(waCode, waNum);

    const phCode = input.phoneSameAsWhatsapp
      ? waCode
      : normalizeCallingCode(input.phoneCode ?? "");
    const phNum = input.phoneSameAsWhatsapp
      ? waNum
      : normalizeLocalPhoneNumber(input.phoneNumber ?? "");
    const phE164 = buildE164(phCode, phNum);

    const referenceCode = await nextFxReferenceCode(tx);
    const { amountSide, amountCurrency } = resolveExchangeAmountSide(
      pair,
      input.amountSide
    );

    const [created] = await tx
      .insert(currencyExchangeRequests)
      .values({
        referenceCode,
        idempotencyKey: input.idempotencyKey || null,
        sourceCurrencyCode: pair.source.code,
        sourceCurrencyLabel: pair.source.displayLabel,
        sourceShortLabel: pair.source.shortLabel,
        targetCurrencyCode: pair.target.code,
        targetCurrencyLabel: pair.target.displayLabel,
        targetShortLabel: pair.target.shortLabel,
        amountOffered: normalizedAmount,
        amountSide,
        amountCurrencyCode: amountCurrency.code,
        amountShortLabel: amountCurrency.shortLabel,
        wechatId: input.wechatId.trim(),
        whatsappCode: waCode,
        whatsappNumber: waNum,
        whatsappE164: waE164,
        phoneSameAsWhatsapp: input.phoneSameAsWhatsapp,
        phoneCode: phCode,
        phoneNumber: phNum,
        phoneE164: phE164,
        status: "New",
      })
      .returning();

    return toPublicSummary(created);
  });
}

export async function updateExchangeRequestAdmin(
  database: Database,
  id: string,
  updates: {
    action?: "mark_contacted";
    status?: CurrencyExchangeStatus;
    adminNotes?: string;
  }
): Promise<CurrencyExchangeRequest> {
  return database.transaction(async (tx) => {
    const locked = await tx.execute(
      sql`SELECT * FROM "currency_exchange_requests" WHERE "id" = ${id} FOR UPDATE`
    );
    if (locked.rows.length === 0) {
      throw new DomainError("Currency exchange request not found.", 404);
    }

    const [current] = await tx
      .select()
      .from(currencyExchangeRequests)
      .where(eq(currencyExchangeRequests.id, id))
      .limit(1);

    if (!current) {
      throw new DomainError("Currency exchange request not found.", 404);
    }

    const nextStatus: CurrencyExchangeStatus =
      updates.action === "mark_contacted"
        ? "Contacted"
        : updates.status ?? current.status;

    const now = new Date();
    const shouldSetFirstContacted =
      !current.firstContactedAt &&
      (nextStatus === "Contacted" || nextStatus === "Completed");

    const [updated] = await tx
      .update(currencyExchangeRequests)
      .set({
        status: nextStatus,
        firstContactedAt: shouldSetFirstContacted
          ? now
          : current.firstContactedAt,
        adminNotes: updates.adminNotes ?? current.adminNotes,
        updatedAt: now,
      })
      .where(eq(currencyExchangeRequests.id, id))
      .returning();

    return updated;
  });
}
