import { db } from "@/db";
import { getActiveRouteCountries } from "@/lib/domain/routes";
import { logSafeServerError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";

export async function GET() {
  try {
    const { home, partners } = await getActiveRouteCountries(db);
    return jsonNoStore({ home, partners });
  } catch (err) {
    logSafeServerError("api/routes/countries:GET", err);
    return jsonError("We couldn’t load the countries.", 500);
  }
}
