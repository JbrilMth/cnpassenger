import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { currencyExchangeRequests } from "@/db/schema";
import { requireApiRole } from "@/lib/auth/session";
import { jsonNoStore } from "@/lib/http/responses";
import { exchangeStatusSchema } from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";
  const direction = searchParams.get("direction")?.trim() || "";

  const conditions = [];
  if (status && exchangeStatusSchema.safeParse(status).success) {
    conditions.push(
      eq(
        currencyExchangeRequests.status,
        status as typeof currencyExchangeRequests.$inferSelect.status
      )
    );
  }
  if (direction === "TO_RMB") {
    conditions.push(eq(currencyExchangeRequests.targetCurrencyCode, "CNY"));
  } else if (direction === "FROM_RMB") {
    conditions.push(eq(currencyExchangeRequests.sourceCurrencyCode, "CNY"));
  } else if (/^[A-Z]{3}$/i.test(direction)) {
    const code = direction.toUpperCase();
    conditions.push(
      or(
        eq(currencyExchangeRequests.sourceCurrencyCode, code),
        eq(currencyExchangeRequests.targetCurrencyCode, code)
      )
    );
  }

  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(currencyExchangeRequests.referenceCode, pattern),
        ilike(currencyExchangeRequests.wechatId, pattern),
        ilike(currencyExchangeRequests.whatsappE164, pattern),
        ilike(currencyExchangeRequests.phoneE164, pattern)
      )
    );
  }

  const rows = await db
    .select()
    .from(currencyExchangeRequests)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(currencyExchangeRequests.createdAt));

  return jsonNoStore({ requests: rows });
}
