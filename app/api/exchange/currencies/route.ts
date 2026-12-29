import { db } from "@/db";
import { getActiveExchangeCurrencies } from "@/lib/domain/exchange";
import { logSafeServerError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { resolveLocaleFromRequest } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export async function GET(request: Request) {
  const locale = resolveLocaleFromRequest(request);
  try {
    const { base, partners } = await getActiveExchangeCurrencies(db);
    return jsonNoStore({ base, partners });
  } catch (err) {
    logSafeServerError("api/exchange/currencies:GET", err);
    return jsonError(getMessages(locale).exchangePage.loadErrorTitle, 500);
  }
}
