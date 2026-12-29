import { eq } from "drizzle-orm";
import { db } from "@/db";
import { countries } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth/session";
import { HOME_COUNTRY_CODE } from "@/lib/domain/routes";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { adminUpdateCountrySchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { code: rawCode } = await context.params;
  const code = rawCode.trim().toUpperCase();

  if (!/^[A-Z]{2}$/.test(code)) {
    return jsonError("Invalid country code.", 400);
  }

  if (code === HOME_COUNTRY_CODE) {
    return jsonError(
      "China (CN) is the permanent home country and must always stay enabled.",
      409,
      { code: "HOME_COUNTRY_LOCKED" }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = adminUpdateCountrySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const [existing] = await db
      .select()
      .from(countries)
      .where(eq(countries.code, code))
      .limit(1);

    if (!existing) {
      return jsonError("Country not found.", 404);
    }

    if (existing.isHome) {
      return jsonError(
        "China (CN) is the permanent home country and cannot be disabled.",
        409
      );
    }

    const [updated] = await db
      .update(countries)
      .set({
        enabled: parsed.data.enabled,
        updatedAt: new Date(),
      })
      .where(eq(countries.code, code))
      .returning();

    return jsonNoStore({ country: updated });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/countries/[code]:PATCH", err);
  }
}
