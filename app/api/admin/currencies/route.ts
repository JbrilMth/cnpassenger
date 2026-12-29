import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { currencies } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth/session";
import {
  BASE_CURRENCY_CODE,
  ISO_CURRENCIES_BY_CODE,
} from "@/lib/constants/currencies";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { adminCreateCurrencySchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const rows = await db
      .select()
      .from(currencies)
      .orderBy(desc(currencies.isBase), asc(currencies.name));

    return jsonNoStore({ currencies: rows });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/currencies:GET", err);
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = adminCreateCurrencySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  const code = parsed.data.code;
  if (code === BASE_CURRENCY_CODE) {
    return jsonError(
      "Chinese yuan (RMB) is already configured as the permanent base currency.",
      409,
      { code: "BASE_CURRENCY_EXISTS" }
    );
  }

  const official = ISO_CURRENCIES_BY_CODE.get(code);
  if (!official) {
    return jsonError("Unknown ISO-4217 currency code.", 400);
  }

  try {
    const [existing] = await db
      .select()
      .from(currencies)
      .where(eq(currencies.code, code))
      .limit(1);

    if (existing) {
      return jsonError(
        `${existing.displayLabel} is already in your currency list.`,
        409,
        { code: "DUPLICATE_CURRENCY" }
      );
    }

    const [created] = await db
      .insert(currencies)
      .values({
        code: official.code,
        name: official.name,
        shortLabel: official.shortLabel,
        displayLabel: official.displayLabel,
        isBase: false,
        enabled: parsed.data.enabled,
      })
      .returning();

    return jsonNoStore({ currency: created }, { status: 201 });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/currencies:POST", err);
  }
}
