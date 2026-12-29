import { eq } from "drizzle-orm";
import { db } from "@/db";
import { currencyExchangeRequests } from "@/db/schema";
import { requireApiRole } from "@/lib/auth/session";
import { updateExchangeRequestAdmin } from "@/lib/domain/exchange";
import { DomainError } from "@/lib/domain/shipments";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { adminCurrencyExchangeUpdateSchema } from "@/lib/validation/schemas";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return jsonError("Currency exchange request not found.", 404);
  }

  const [row] = await db
    .select()
    .from(currencyExchangeRequests)
    .where(eq(currencyExchangeRequests.id, id))
    .limit(1);

  if (!row) {
    return jsonError("Currency exchange request not found.", 404);
  }

  return jsonNoStore({ request: row });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return jsonError("Currency exchange request not found.", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = adminCurrencyExchangeUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const updated = await updateExchangeRequestAdmin(db, id, parsed.data);
    return jsonNoStore({ request: updated });
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, { code: err.code });
    }
    throw err;
  }
}
