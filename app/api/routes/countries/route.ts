import { db } from "@/db";
import { getActiveRouteCountries } from "@/lib/domain/routes";
import { logSafeServerError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { resolveLocaleFromRequest } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export async function GET(request: Request) {
  const locale = resolveLocaleFromRequest(request);
  try {
    const { home, partners } = await getActiveRouteCountries(db);
    return jsonNoStore({ home, partners });
  } catch (err) {
    logSafeServerError("api/routes/countries:GET", err);
    return jsonError(getMessages(locale).sendAnItem.loadError, 500);
  }
}
