import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, requests, shipments, trips } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth/session";
import { DomainError, transitionShipmentStage } from "@/lib/domain/shipments";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { shipmentActionSchema } from "@/lib/validation/schemas";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return jsonError("Shipment not found.", 404);

  try {
    const [shipment] = await db
      .select()
      .from(shipments)
      .where(eq(shipments.id, id))
      .limit(1);

    if (!shipment) return jsonError("Shipment not found.", 404);

    const [reqRow, tripRow] = await Promise.all([
      shipment.requestId
        ? db
            .select({ request: requests, customer: profiles })
            .from(requests)
            .innerJoin(profiles, eq(requests.customerProfileId, profiles.id))
            .where(eq(requests.id, shipment.requestId))
            .limit(1)
        : Promise.resolve([]),
      shipment.tripId
        ? db
            .select({ trip: trips, traveler: profiles })
            .from(trips)
            .innerJoin(profiles, eq(trips.travelerProfileId, profiles.id))
            .where(eq(trips.id, shipment.tripId))
            .limit(1)
        : Promise.resolve([]),
    ]);

    return jsonNoStore({
      shipment,
      request: reqRow[0]?.request ?? null,
      customer: reqRow[0]?.customer ?? null,
      trip: tripRow[0]?.trip ?? null,
      traveler: tripRow[0]?.traveler ?? null,
    });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/shipments/[id]:GET", err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return jsonError("Shipment not found.", 404);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = shipmentActionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const result = await transitionShipmentStage(db, {
      shipmentId: id,
      ...parsed.data,
    });
    return jsonNoStore(result);
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, { code: err.code });
    }
    return handleUnexpectedApiError("api/admin/shipments/[id]:PATCH", err);
  }
}
