import { eq } from "drizzle-orm";
import { db } from "@/db";
import { currencies } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth/session";
import { BASE_CURRENCY_CODE } from "@/lib/constants/currencies";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { adminUpdateCurrencySchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { code: rawCode } = await context.params;
  const code = rawCode.trim().toUpperCase();

  if (!/^[A-Z]{3}$/.test(code)) {
    return jsonError("Invalid currency code.", 400);
  }

  if (code === BASE_CURRENCY_CODE) {
    return jsonError(
      "Chinese yuan (RMB) is the permanent base currency and must stay enabled.",
      409,
      { code: "BASE_CURRENCY_LOCKED" }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = adminUpdateCurrencySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const [existing] = await db
      .select()
      .from(currencies)
      .where(eq(currencies.code, code))
      .limit(1);

    if (!existing) {
      return jsonError("Currency not found.", 404);
    }

    if (existing.isBase) {
      return jsonError(
        "Chinese yuan (RMB) is the permanent base currency and cannot be disabled.",
        409
      );
    }

    const [updated] = await db
      .update(currencies)
      .set({
        enabled: parsed.data.enabled,
        updatedAt: new Date(),
      })
      .where(eq(currencies.code, code))
      .returning();

    return jsonNoStore({ currency: updated });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/currencies/[code]:PATCH", err);
  }
}
