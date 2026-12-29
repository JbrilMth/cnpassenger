import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { trips } from "@/db/schema";
import { requireApiRole } from "@/lib/auth/session";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["traveler"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return jsonError("Trip not found.", 404);
  }

  try {
    const [trip] = await db
      .select({
        id: trips.id,
        referenceCode: trips.referenceCode,
        departureCountry: trips.departureCountry,
        departureCity: trips.departureCity,
        receivingAddress: trips.receivingAddress,
        departureDate: trips.departureDate,
        departureFlightNumber: trips.departureFlightNumber,
        receivingCutoffDate: trips.receivingCutoffDate,
        arrivalCountry: trips.arrivalCountry,
        arrivalCity: trips.arrivalCity,
        arrivalDate: trips.arrivalDate,
        arrivalFlightNumber: trips.arrivalFlightNumber,
        totalCapacityKg: trips.totalCapacityKg,
        remainingCapacityKg: trips.remainingCapacityKg,
        pricePerKgRmb: trips.pricePerKgRmb,
        requirements: trips.requirements,
        status: trips.status,
        createdAt: trips.createdAt,
        updatedAt: trips.updatedAt,
      })
      .from(trips)
      .where(and(eq(trips.id, id), eq(trips.travelerProfileId, auth.profile.id)))
      .limit(1);

    if (!trip) {
      return jsonError("Trip not found.", 404);
    }

    return jsonNoStore({ trip });
  } catch (err) {
    return handleUnexpectedApiError("api/traveler/trips/[id]:GET", err);
  }
}
