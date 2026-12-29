import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { countries } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth/session";
import { ISO_COUNTRIES_BY_CODE } from "@/lib/constants/iso-countries";
import { HOME_COUNTRY_CODE } from "@/lib/domain/routes";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { adminCreateCountrySchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const rows = await db
      .select()
      .from(countries)
      .orderBy(desc(countries.isHome), asc(countries.name));

    return jsonNoStore({ countries: rows });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/countries:GET", err);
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

  const parsed = adminCreateCountrySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  const code = parsed.data.code;
  if (code === HOME_COUNTRY_CODE) {
    return jsonError(
      "China (CN) is already configured as the permanent home country.",
      409,
      { code: "HOME_COUNTRY_EXISTS" }
    );
  }

  const official = ISO_COUNTRIES_BY_CODE.get(code);
  if (!official) {
    return jsonError("Unknown ISO-3166-1 country code.", 400);
  }

  try {
    const [existing] = await db
      .select()
      .from(countries)
      .where(eq(countries.code, code))
      .limit(1);

    if (existing) {
      return jsonError(
        `${existing.name} (${existing.code}) is already in your country list. Enable or disable it from the list below.`,
        409,
        { code: "DUPLICATE_COUNTRY" }
      );
    }

    const [created] = await db
      .insert(countries)
      .values({
        code: official.code,
        name: official.name,
        isHome: false,
        enabled: parsed.data.enabled,
      })
      .returning();

    return jsonNoStore({ country: created }, { status: 201 });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/countries:POST", err);
  }
}
