import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { trips } from "@/db/schema";
import { requireApiRole } from "@/lib/auth/session";
import { createTripRecord, DomainError } from "@/lib/domain/shipments";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { tripCreateSchema } from "@/lib/validation/schemas";

const TRAVELER_TRIP_COLUMNS = {
  id: trips.id,
  referenceCode: trips.referenceCode,
  departureCountry: trips.departureCountry,
  departureCountryCode: trips.departureCountryCode,
  departureCity: trips.departureCity,
  receivingAddress: trips.receivingAddress,
  departureDate: trips.departureDate,
  departureFlightNumber: trips.departureFlightNumber,
  receivingCutoffDate: trips.receivingCutoffDate,
  arrivalCountry: trips.arrivalCountry,
  arrivalCountryCode: trips.arrivalCountryCode,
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
} as const;

function serializePublicTrip(trip: typeof trips.$inferSelect) {
  return {
    id: trip.id,
    referenceCode: trip.referenceCode,
    departureCountry: trip.departureCountry,
    departureCountryCode: trip.departureCountryCode,
    departureCity: trip.departureCity,
    receivingAddress: trip.receivingAddress,
    departureDate: trip.departureDate,
    departureFlightNumber: trip.departureFlightNumber,
    receivingCutoffDate: trip.receivingCutoffDate,
    arrivalCountry: trip.arrivalCountry,
    arrivalCountryCode: trip.arrivalCountryCode,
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
  };
}

export async function GET() {
  const auth = await requireApiRole(["traveler"]);
  if (!auth.ok) return auth.response;

  try {
    const rows = await db
      .select(TRAVELER_TRIP_COLUMNS)
      .from(trips)
      .where(eq(trips.travelerProfileId, auth.profile.id))
      .orderBy(desc(trips.createdAt));

    return jsonNoStore({ trips: rows });
  } catch (err) {
    return handleUnexpectedApiError("api/traveler/trips:GET", err);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiRole(["traveler"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = tripCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Please correct the highlighted fields.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const created = await createTripRecord(db, {
      ...parsed.data,
      travelerProfileId: auth.profile.id,
    });
    return jsonNoStore({ trip: serializePublicTrip(created) }, { status: 201 });
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, {
        code: err.code,
        fieldErrors: err.fieldErrors,
      });
    }
    return handleUnexpectedApiError("api/traveler/trips:POST", err);
  }
}
