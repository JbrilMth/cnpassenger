import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { profiles, trips } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth/session";
import { createTripRecord, DomainError } from "@/lib/domain/shipments";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { applicationStatusSchema, tripCreateSchema } from "@/lib/validation/schemas";
import { z } from "zod";

const adminTripCreateSchema = tripCreateSchema.extend({
  travelerProfileId: z.string().uuid("Select a traveler account."),
  adminNotes: z.string().max(4000).optional().default(""),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";
  const route = searchParams.get("route")?.trim() || "";

  const conditions = [];
  if (status && applicationStatusSchema.safeParse(status).success) {
    conditions.push(eq(trips.status, status as typeof trips.$inferSelect.status));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(trips.referenceCode, pattern),
        ilike(profiles.username, pattern),
        ilike(profiles.fullName, pattern),
        ilike(profiles.phoneE164, pattern),
        ilike(profiles.whatsappE164, pattern),
        ilike(profiles.wechatId, pattern)
      )
    );
  }
  if (route) {
    const pattern = `%${route}%`;
    conditions.push(
      or(
        ilike(trips.departureCity, pattern),
        ilike(trips.departureCountry, pattern),
        ilike(trips.arrivalCity, pattern),
        ilike(trips.arrivalCountry, pattern)
      )
    );
  }

  try {
    const rows = await db
      .select({
        trip: trips,
        traveler: profiles,
      })
      .from(trips)
      .innerJoin(profiles, eq(trips.travelerProfileId, profiles.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(trips.createdAt));

    return jsonNoStore({ trips: rows });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/trips:GET", err);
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

  const parsed = adminTripCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  const [traveler] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, parsed.data.travelerProfileId))
    .limit(1);

  if (!traveler) {
    return jsonError("Selected traveler account was not found.", 404);
  }
  if (traveler.role !== "traveler") {
    return jsonError("Trips can only be created for accounts with the Traveler role.", 400);
  }
  if (traveler.status !== "active") {
    return jsonError("Cannot create a trip for a deactivated account.", 409);
  }

  try {
    const created = await createTripRecord(db, {
      ...parsed.data,
      travelerProfileId: traveler.id,
    });

    if (parsed.data.adminNotes) {
      await db
        .update(trips)
        .set({ adminNotes: parsed.data.adminNotes })
        .where(eq(trips.id, created.id));
    }

    return jsonNoStore({ trip: created }, { status: 201 });
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, {
        code: err.code,
        fieldErrors: err.fieldErrors,
      });
    }
    return handleUnexpectedApiError("api/admin/trips:POST", err);
  }
}
