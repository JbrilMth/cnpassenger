import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, shipments, trips } from "@/db/schema";
import { requireApiRole } from "@/lib/auth/session";
import {
  deleteTripSafe,
  DomainError,
  getDeleteImpact,
  updateTripAdmin,
} from "@/lib/domain/shipments";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { adminTripUpdateSchema } from "@/lib/validation/schemas";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return jsonError("Trip not found.", 404);

  const [row] = await db
    .select({ trip: trips, traveler: profiles })
    .from(trips)
    .innerJoin(profiles, eq(trips.travelerProfileId, profiles.id))
    .where(eq(trips.id, id))
    .limit(1);

  if (!row) return jsonError("Trip not found.", 404);

  const linkedShipments = await db
    .select()
    .from(shipments)
    .where(eq(shipments.tripId, id))
    .orderBy(desc(shipments.assignedAt));

  const deleteImpact = await getDeleteImpact(db, "trip", id);

  return jsonNoStore({
    trip: row.trip,
    traveler: row.traveler,
    shipments: linkedShipments,
    deleteImpact,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return jsonError("Trip not found.", 404);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = adminTripUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const result = await updateTripAdmin(db, id, parsed.data);
    return jsonNoStore(result);
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, {
        code: err.code,
        fieldErrors: err.fieldErrors,
      });
    }
    throw err;
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return jsonError("Trip not found.", 404);

  try {
    await deleteTripSafe(db, id);
    return jsonNoStore({ deleted: true });
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, {
        code: err.code,
        fieldErrors: err.fieldErrors,
      });
    }
    throw err;
  }
}
