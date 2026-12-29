import { db } from "@/db";
import { getActiveRouteCountries } from "@/lib/domain/routes";
import { jsonError, jsonNoStore } from "@/lib/http/responses";

export async function GET() {
  try {
    const { home, partners } = await getActiveRouteCountries(db);
    return jsonNoStore({ home, partners });
  } catch {
    return jsonError("We couldn’t load the countries.", 500);
  }
}
