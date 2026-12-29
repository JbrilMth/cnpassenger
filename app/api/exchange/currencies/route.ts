import { db } from "@/db";
import { getActiveExchangeCurrencies } from "@/lib/domain/exchange";
import { jsonError, jsonNoStore } from "@/lib/http/responses";

export async function GET() {
  try {
    const { base, partners } = await getActiveExchangeCurrencies(db);
    return jsonNoStore({ base, partners });
  } catch {
    return jsonError("We couldn’t load available currencies.", 500);
  }
}
