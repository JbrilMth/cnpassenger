import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { trips } from "@/db/schema";
import { requireApiRole } from "@/lib/auth/session";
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

  const [trip] = await db
    .select()
    .from(trips)
    .where(and(eq(trips.id, id), eq(trips.travelerProfileId, auth.profile.id)))
    .limit(1);

  if (!trip) {
    return jsonError("Trip not found.", 404);
  }

  return jsonNoStore({
    trip: {
      id: trip.id,
      referenceCode: trip.referenceCode,
      departureCountry: trip.departureCountry,
      departureCity: trip.departureCity,
      receivingAddress: trip.receivingAddress,
      departureDate: trip.departureDate,
      departureFlightNumber: trip.departureFlightNumber,
      receivingCutoffDate: trip.receivingCutoffDate,
      arrivalCountry: trip.arrivalCountry,
      arrivalCity: trip.arrivalCity,
      arrivalDate: trip.arrivalDate,
      arrivalFlightNumber: trip.arrivalFlightNumber,
      totalCapacityKg: trip.totalCapacityKg,
      remainingCapacityKg: trip.remainingCapacityKg,
      pricePerKgRmb: trip.pricePerKgRmb,
      requirements: trip.requirements,
      status: trip.status,
      createdAt: trip.createdAt,
      updatedAt: trip.updatedAt,
    },
  });
}
