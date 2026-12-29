import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import type { Database } from "@/db";
import {
  profiles,
  requests,
  shipments,
  trips,
  type ApplicationStatus,
  type DeliveryRequest,
  type Profile,
  type Shipment,
  type Trip,
} from "@/db/schema";
import {
  formatReference,
  formatRouteLabel,
  getTodayLocalDateString,
  hundredthsToDbString,
  multiplyWeightAndRateHundredths,
  parseDecimalToHundredths,
} from "@/lib/domain/format";
import { validateAndResolveRoute } from "@/lib/domain/routes";

export class DomainError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    statusCode = 400,
    code = "DOMAIN_ERROR",
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "DomainError";
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

type DbExecutor = Parameters<Parameters<Database["transaction"]>[0]>[0] | Database;

export async function nextReferenceCode(
  executor: DbExecutor,
  kind: "trip" | "request" | "shipment"
): Promise<string> {
  const seqName =
    kind === "trip"
      ? "trip_ref_seq"
      : kind === "request"
        ? "request_ref_seq"
        : "shipment_ref_seq";
  const prefix = kind === "trip" ? "EWT" : kind === "request" ? "RD" : "SHP";

  const result = await executor.execute(
    sql`SELECT nextval(${sql.raw(`'public.${seqName}'`)}) AS seq_val`
  );
  const row = result.rows[0] as { seq_val?: string | number } | undefined;
  const seqVal = row?.seq_val;
  if (seqVal === undefined || seqVal === null) {
    throw new Error(`Failed to allocate sequence value for ${seqName}`);
  }
  return formatReference(prefix, seqVal);
}

export function calculateAssignmentPreview(params: {
  tripRemainingKg: string | number;
  agreedWeightKg: string | number;
  agreedPricePerKgRmb: string | number;
}) {
  const remainingHundredths = parseDecimalToHundredths(params.tripRemainingKg);
  const agreedHundredths = parseDecimalToHundredths(params.agreedWeightKg);
  const rateHundredths = parseDecimalToHundredths(params.agreedPricePerKgRmb);

  const totalPriceHundredths = multiplyWeightAndRateHundredths(
    agreedHundredths,
    rateHundredths
  );
  const afterRemainingHundredths = remainingHundredths - agreedHundredths;

  return {
    agreedWeightKg: hundredthsToDbString(agreedHundredths),
    agreedPricePerKgRmb: hundredthsToDbString(rateHundredths),
    baseDeliveryPriceRmb: hundredthsToDbString(totalPriceHundredths),
    remainingAfterKg: hundredthsToDbString(afterRemainingHundredths),
    hasSufficientCapacity: afterRemainingHundredths >= 0,
  };
}

export interface TripCompatibilityResult {
  compatible: boolean;
  score: number;
  reasons: string[];
  blockers: string[];
}

export function evaluateTripCompatibility(
  request: Pick<
    DeliveryRequest,
    | "pickupCountry"
    | "pickupCountryCode"
    | "pickupCity"
    | "destinationCountry"
    | "destinationCountryCode"
    | "destinationCity"
    | "requestedWeightKg"
    | "routeReviewRequired"
  >,
  trip: Pick<
    Trip,
    | "departureCountry"
    | "departureCountryCode"
    | "departureCity"
    | "arrivalCountry"
    | "arrivalCountryCode"
    | "arrivalCity"
    | "receivingCutoffDate"
    | "remainingCapacityKg"
    | "status"
    | "routeReviewRequired"
  >,
  todayDate = getTodayLocalDateString()
): TripCompatibilityResult {
  const reasons: string[] = [];
  const blockers: string[] = [];
  let score = 0;

  const norm = (s: string) => s.trim().toLowerCase();

  if (trip.routeReviewRequired || request.routeReviewRequired) {
    blockers.push("Route requires admin review before assignment");
  }

  const depCountryMatch =
    trip.departureCountryCode && request.pickupCountryCode
      ? trip.departureCountryCode === request.pickupCountryCode
      : norm(trip.departureCountry) === norm(request.pickupCountry);
  const arrCountryMatch =
    trip.arrivalCountryCode && request.destinationCountryCode
      ? trip.arrivalCountryCode === request.destinationCountryCode
      : norm(trip.arrivalCountry) === norm(request.destinationCountry);
  const depCityMatch = norm(trip.departureCity) === norm(request.pickupCity);
  const arrCityMatch = norm(trip.arrivalCity) === norm(request.destinationCity);

  if (depCountryMatch && arrCountryMatch) {
    score += 40;
    reasons.push("Matches origin and destination countries");
  } else {
    blockers.push("Different country direction");
  }

  if (depCityMatch) {
    score += 25;
    reasons.push(`Departs from ${trip.departureCity}`);
  }
  if (arrCityMatch) {
    score += 25;
    reasons.push(`Arrives in ${trip.arrivalCity}`);
  }

  if (trip.status === "Ended" || trip.status === "Failed") {
    blockers.push(`Trip status is ${trip.status}`);
  } else {
    score += 10;
  }

  if (trip.receivingCutoffDate < todayDate) {
    blockers.push(`Receiving cutoff passed (${trip.receivingCutoffDate})`);
  } else {
    reasons.push(`Accepts goods until ${trip.receivingCutoffDate}`);
  }

  const reqHundredths = parseDecimalToHundredths(request.requestedWeightKg);
  const remHundredths = parseDecimalToHundredths(trip.remainingCapacityKg);
  if (remHundredths < reqHundredths) {
    blockers.push(
      `Remaining ${hundredthsToDbString(remHundredths)} kg is less than requested ${hundredthsToDbString(reqHundredths)} kg`
    );
  } else {
    score += 15;
    reasons.push("Sufficient luggage capacity");
  }

  return {
    compatible: blockers.length === 0,
    score,
    reasons,
    blockers,
  };
}

export async function createTripRecord(
  database: Database,
  input: {
    travelerProfileId: string;
    departureCountry: string;
    departureCity: string;
    receivingAddress: string;
    departureDate: string;
    departureFlightNumber: string;
    receivingCutoffDate: string;
    arrivalCountry: string;
    arrivalCity: string;
    arrivalDate: string;
    arrivalFlightNumber: string;
    totalCapacityKg: string;
    pricePerKgRmb: string;
    requirements: string;
    idempotencyKey?: string;
  }
): Promise<Trip> {
  return database.transaction(async (tx) => {
    if (input.idempotencyKey) {
      const [existing] = await tx
        .select()
        .from(trips)
        .where(
          and(
            eq(trips.idempotencyKey, input.idempotencyKey),
            eq(trips.travelerProfileId, input.travelerProfileId)
          )
        )
        .limit(1);
      if (existing) {
        return existing;
      }
    }

    const routeCheck = await validateAndResolveRoute({
      executor: tx,
      fromInput: input.departureCountry,
      toInput: input.arrivalCountry,
      fromField: "departureCountry",
      toField: "arrivalCountry",
    });
    if (!routeCheck.ok) {
      throw new DomainError(
        routeCheck.error,
        400,
        "INVALID_ROUTE",
        routeCheck.fieldErrors
      );
    }

    const totalHundredths = parseDecimalToHundredths(input.totalCapacityKg);
    const rateHundredths = parseDecimalToHundredths(input.pricePerKgRmb);
    const referenceCode = await nextReferenceCode(tx, "trip");

    const [created] = await tx
      .insert(trips)
      .values({
        referenceCode,
        idempotencyKey: input.idempotencyKey || null,
        travelerProfileId: input.travelerProfileId,
        departureCountry: routeCheck.from.name,
        departureCountryCode: routeCheck.from.code,
        departureCity: input.departureCity,
        receivingAddress: input.receivingAddress,
        departureDate: input.departureDate,
        departureFlightNumber: input.departureFlightNumber,
        receivingCutoffDate: input.receivingCutoffDate,
        arrivalCountry: routeCheck.to.name,
        arrivalCountryCode: routeCheck.to.code,
        arrivalCity: input.arrivalCity,
        arrivalDate: input.arrivalDate,
        arrivalFlightNumber: input.arrivalFlightNumber,
        totalCapacityKg: hundredthsToDbString(totalHundredths),
        remainingCapacityKg: hundredthsToDbString(totalHundredths),
        pricePerKgRmb: hundredthsToDbString(rateHundredths),
        requirements: input.requirements,
        status: "Submitted",
        routeReviewRequired: false,
        routeReviewReason: null,
      })
      .returning();

    return created;
  });
}

export async function createRequestRecord(
  database: Database,
  input: {
    customerProfileId: string;
    pickupCountry: string;
    pickupCity: string;
    pickupAddress: string;
    destinationCountry: string;
    destinationCity: string;
    destinationAddress: string;
    goodsDescription: string;
    requestedWeightKg: string;
    idempotencyKey?: string;
  }
): Promise<DeliveryRequest> {
  return database.transaction(async (tx) => {
    if (input.idempotencyKey) {
      const [existing] = await tx
        .select()
        .from(requests)
        .where(
          and(
            eq(requests.idempotencyKey, input.idempotencyKey),
            eq(requests.customerProfileId, input.customerProfileId)
          )
        )
        .limit(1);
      if (existing) {
        return existing;
      }
    }

    const routeCheck = await validateAndResolveRoute({
      executor: tx,
      fromInput: input.pickupCountry,
      toInput: input.destinationCountry,
      fromField: "pickupCountry",
      toField: "destinationCountry",
    });
    if (!routeCheck.ok) {
      throw new DomainError(
        routeCheck.error,
        400,
        "INVALID_ROUTE",
        routeCheck.fieldErrors
      );
    }

    const weightHundredths = parseDecimalToHundredths(input.requestedWeightKg);
    const referenceCode = await nextReferenceCode(tx, "request");

    const [created] = await tx
      .insert(requests)
      .values({
        referenceCode,
        idempotencyKey: input.idempotencyKey || null,
        customerProfileId: input.customerProfileId,
        pickupCountry: routeCheck.from.name,
        pickupCountryCode: routeCheck.from.code,
        pickupCity: input.pickupCity,
        pickupAddress: input.pickupAddress,
        destinationCountry: routeCheck.to.name,
        destinationCountryCode: routeCheck.to.code,
        destinationCity: input.destinationCity,
        destinationAddress: input.destinationAddress,
        goodsDescription: input.goodsDescription,
        requestedWeightKg: hundredthsToDbString(weightHundredths),
        status: "Submitted",
        routeReviewRequired: false,
        routeReviewReason: null,
      })
      .returning();

    return created;
  });
}

export async function assignRequestToTrip(
  database: Database,
  input: {
    requestId: string;
    tripId: string;
    agreedWeightKg: string | number;
    agreedPricePerKgRmb: string | number;
    idempotencyKey?: string;
    todayDate?: string;
  }
): Promise<{
  shipment: Shipment;
  trip: Trip;
  request: DeliveryRequest;
}> {
  const todayDate = input.todayDate ?? getTodayLocalDateString();
  const agreedHundredths = parseDecimalToHundredths(input.agreedWeightKg);
  const rateHundredths = parseDecimalToHundredths(input.agreedPricePerKgRmb);

  if (agreedHundredths <= 0) {
    throw new DomainError("Agreed weight must be greater than 0 kg.", 400);
  }
  if (rateHundredths <= 0) {
    throw new DomainError("Agreed price per kg must be greater than 0 RMB.", 400);
  }

  return database.transaction(async (tx) => {
    if (input.idempotencyKey) {
      const [existingShipment] = await tx
        .select()
        .from(shipments)
        .where(eq(shipments.idempotencyKey, input.idempotencyKey))
        .limit(1);
      if (existingShipment) {
        const [trip] = existingShipment.tripId
          ? await tx
              .select()
              .from(trips)
              .where(eq(trips.id, existingShipment.tripId))
              .limit(1)
          : [];
        const [req] = existingShipment.requestId
          ? await tx
              .select()
              .from(requests)
              .where(eq(requests.id, existingShipment.requestId))
              .limit(1)
          : [];
        if (trip && req) {
          return { shipment: existingShipment, trip, request: req };
        }
      }
    }

    // Lock trip and request rows in deterministic order to avoid deadlocks under concurrency.
    const lockedTripResult = await tx.execute(
      sql`SELECT * FROM "trips" WHERE "id" = ${input.tripId} FOR UPDATE`
    );
    if (lockedTripResult.rows.length === 0) {
      throw new DomainError("Selected trip no longer exists.", 404, "TRIP_NOT_FOUND");
    }

    const lockedReqResult = await tx.execute(
      sql`SELECT * FROM "requests" WHERE "id" = ${input.requestId} FOR UPDATE`
    );
    if (lockedReqResult.rows.length === 0) {
      throw new DomainError(
        "Selected request no longer exists.",
        404,
        "REQUEST_NOT_FOUND"
      );
    }

    const [trip] = await tx
      .select()
      .from(trips)
      .where(eq(trips.id, input.tripId))
      .limit(1);
    const [req] = await tx
      .select()
      .from(requests)
      .where(eq(requests.id, input.requestId))
      .limit(1);

    if (!trip || !req) {
      throw new DomainError("Trip or request record not found.", 404);
    }

    if (req.status === "Ended" || req.status === "Failed") {
      throw new DomainError(
        `Request ${req.referenceCode} is ${req.status} and cannot be assigned.`,
        409,
        "REQUEST_CLOSED"
      );
    }

    if (trip.status === "Ended" || trip.status === "Failed") {
      throw new DomainError(
        `Trip ${trip.referenceCode} is ${trip.status} and cannot accept assignments.`,
        409,
        "TRIP_CLOSED"
      );
    }

    if (trip.receivingCutoffDate < todayDate) {
      throw new DomainError(
        `Trip ${trip.referenceCode} receiving window ended on ${trip.receivingCutoffDate}.`,
        409,
        "RECEIVING_WINDOW_EXPIRED"
      );
    }

    if (trip.routeReviewRequired || req.routeReviewRequired) {
      throw new DomainError(
        "Historical route flagged for admin review cannot be assigned until its route countries are verified.",
        409,
        "ROUTE_REVIEW_REQUIRED"
      );
    }

    if (
      !trip.departureCountryCode ||
      !trip.arrivalCountryCode ||
      !req.pickupCountryCode ||
      !req.destinationCountryCode
    ) {
      throw new DomainError(
        "Trip or request is missing verified country codes.",
        409,
        "ROUTE_COUNTRY_UNMAPPED"
      );
    }

    if (
      trip.departureCountryCode !== req.pickupCountryCode ||
      trip.arrivalCountryCode !== req.destinationCountryCode
    ) {
      throw new DomainError(
        `Route direction mismatch: request (${req.pickupCountry} → ${req.destinationCountry}) cannot be assigned to trip (${trip.departureCountry} → ${trip.arrivalCountry}).`,
        409,
        "ROUTE_DIRECTION_MISMATCH"
      );
    }

    const assignmentRouteCheck = await validateAndResolveRoute({
      executor: tx,
      fromInput: trip.departureCountryCode,
      toInput: trip.arrivalCountryCode,
    });
    if (!assignmentRouteCheck.ok) {
      throw new DomainError(
        assignmentRouteCheck.error,
        409,
        "INVALID_ROUTE"
      );
    }

    const [existingActive] = await tx
      .select()
      .from(shipments)
      .where(
        and(
          eq(shipments.requestId, req.id),
          inArray(shipments.stage, ["assigned", "picked_up", "delivered"])
        )
      )
      .limit(1);

    if (existingActive) {
      throw new DomainError(
        `Request ${req.referenceCode} already has an active shipment (${existingActive.referenceCode}). Cancel or resolve it before reassigning.`,
        409,
        "REQUEST_ALREADY_ASSIGNED"
      );
    }

    // Recompute committed weight directly from active/delivered shipments under lock.
    const committedRows = await tx
      .select({ agreedWeightKg: shipments.agreedWeightKg })
      .from(shipments)
      .where(
        and(
          eq(shipments.tripId, trip.id),
          inArray(shipments.stage, ["assigned", "picked_up", "delivered"])
        )
      );

    const totalHundredths = parseDecimalToHundredths(trip.totalCapacityKg);
    const committedHundredths = committedRows.reduce(
      (sum, row) => sum + parseDecimalToHundredths(row.agreedWeightKg),
      0
    );
    const actualRemainingHundredths = totalHundredths - committedHundredths;

    if (agreedHundredths > actualRemainingHundredths) {
      throw new DomainError(
        `Insufficient capacity on ${trip.referenceCode}: only ${hundredthsToDbString(Math.max(0, actualRemainingHundredths))} kg left, but ${hundredthsToDbString(agreedHundredths)} kg was requested.`,
        409,
        "INSUFFICIENT_CAPACITY"
      );
    }

    const newRemainingHundredths = actualRemainingHundredths - agreedHundredths;
    const baseDeliveryPriceHundredths = multiplyWeightAndRateHundredths(
      agreedHundredths,
      rateHundredths
    );

    const [travelerProfile] = await tx
      .select()
      .from(profiles)
      .where(eq(profiles.id, trip.travelerProfileId))
      .limit(1);
    const [customerProfile] = await tx
      .select()
      .from(profiles)
      .where(eq(profiles.id, req.customerProfileId))
      .limit(1);

    const shipmentRef = await nextReferenceCode(tx, "shipment");

    const [createdShipment] = await tx
      .insert(shipments)
      .values({
        referenceCode: shipmentRef,
        idempotencyKey: input.idempotencyKey || null,
        requestId: req.id,
        tripId: trip.id,
        requestRefSnapshot: req.referenceCode,
        tripRefSnapshot: trip.referenceCode,
        routeSnapshot: formatRouteLabel(
          trip.departureCity,
          trip.departureCountry,
          trip.arrivalCity,
          trip.arrivalCountry
        ),
        customerNameSnapshot: customerProfile?.fullName ?? "Customer",
        travelerNameSnapshot: travelerProfile?.fullName ?? "Traveler",
        agreedWeightKg: hundredthsToDbString(agreedHundredths),
        agreedPricePerKgRmb: hundredthsToDbString(rateHundredths),
        baseDeliveryPriceRmb: hundredthsToDbString(baseDeliveryPriceHundredths),
        stage: "assigned",
      })
      .returning();

    const [updatedTrip] = await tx
      .update(trips)
      .set({
        remainingCapacityKg: hundredthsToDbString(newRemainingHundredths),
        updatedAt: new Date(),
      })
      .where(eq(trips.id, trip.id))
      .returning();

    return {
      shipment: createdShipment,
      trip: updatedTrip,
      request: req,
    };
  });
}

export async function transitionShipmentStage(
  database: Database,
  input: {
    shipmentId: string;
    action:
      | "mark_picked_up"
      | "mark_delivered"
      | "cancel_before_pickup"
      | "update_resolution";
    cancelReason?: string;
    resolutionNotes?: string;
    needsManualResolution?: boolean;
  }
): Promise<{ shipment: Shipment; trip: Trip | null }> {
  return database.transaction(async (tx) => {
    const locked = await tx.execute(
      sql`SELECT * FROM "shipments" WHERE "id" = ${input.shipmentId} FOR UPDATE`
    );
    if (locked.rows.length === 0) {
      throw new DomainError("Shipment not found.", 404, "SHIPMENT_NOT_FOUND");
    }

    const [current] = await tx
      .select()
      .from(shipments)
      .where(eq(shipments.id, input.shipmentId))
      .limit(1);

    if (!current) {
      throw new DomainError("Shipment not found.", 404);
    }

    let lockedTrip: Trip | null = null;
    if (current.tripId) {
      await tx.execute(
        sql`SELECT * FROM "trips" WHERE "id" = ${current.tripId} FOR UPDATE`
      );
      const [foundTrip] = await tx
        .select()
        .from(trips)
        .where(eq(trips.id, current.tripId))
        .limit(1);
      lockedTrip = foundTrip ?? null;
    }

    if (input.action === "update_resolution") {
      const [updated] = await tx
        .update(shipments)
        .set({
          resolutionNotes: input.resolutionNotes ?? current.resolutionNotes,
          needsManualResolution:
            input.needsManualResolution ?? current.needsManualResolution,
          updatedAt: new Date(),
        })
        .where(eq(shipments.id, current.id))
        .returning();
      return { shipment: updated, trip: lockedTrip };
    }

    if (input.action === "mark_picked_up") {
      if (current.stage !== "assigned") {
        throw new DomainError(
          `Only assigned shipments can be marked picked up (current stage: ${current.stage}).`,
          409
        );
      }
      const [updated] = await tx
        .update(shipments)
        .set({
          stage: "picked_up",
          pickedUpAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(shipments.id, current.id))
        .returning();
      return { shipment: updated, trip: lockedTrip };
    }

    if (input.action === "mark_delivered") {
      if (current.stage !== "picked_up" && current.stage !== "assigned") {
        throw new DomainError(
          `Shipment in stage "${current.stage}" cannot be marked delivered.`,
          409
        );
      }
      const now = new Date();
      const [updated] = await tx
        .update(shipments)
        .set({
          stage: "delivered",
          pickedUpAt: current.pickedUpAt ?? now,
          deliveredAt: now,
          needsManualResolution: false,
          updatedAt: now,
        })
        .where(eq(shipments.id, current.id))
        .returning();
      // Capacity stays consumed on the trip.
      return { shipment: updated, trip: lockedTrip };
    }

    // cancel_before_pickup
    if (current.stage !== "assigned") {
      throw new DomainError(
        current.stage === "picked_up" || current.stage === "delivered"
          ? "Cannot cancel a shipment after pickup; resolve it manually instead so committed capacity stays accounted for."
          : "Shipment is already canceled.",
        409
      );
    }

    const now = new Date();
    const [updated] = await tx
      .update(shipments)
      .set({
        stage: "canceled",
        canceledAt: now,
        cancelReason: input.cancelReason?.trim() || "Canceled before pickup by admin",
        updatedAt: now,
      })
      .where(eq(shipments.id, current.id))
      .returning();

    let updatedTrip = lockedTrip;
    if (lockedTrip) {
      const committedRows = await tx
        .select({ agreedWeightKg: shipments.agreedWeightKg })
        .from(shipments)
        .where(
          and(
            eq(shipments.tripId, lockedTrip.id),
            inArray(shipments.stage, ["assigned", "picked_up", "delivered"])
          )
        );
      const totalHundredths = parseDecimalToHundredths(lockedTrip.totalCapacityKg);
      const committedHundredths = committedRows.reduce(
        (sum, r) => sum + parseDecimalToHundredths(r.agreedWeightKg),
        0
      );
      const newRemaining = Math.max(0, totalHundredths - committedHundredths);

      const [savedTrip] = await tx
        .update(trips)
        .set({
          remainingCapacityKg: hundredthsToDbString(newRemaining),
          updatedAt: now,
        })
        .where(eq(trips.id, lockedTrip.id))
        .returning();
      updatedTrip = savedTrip;
    }

    return { shipment: updated, trip: updatedTrip };
  });
}

export async function updateTripAdmin(
  database: Database,
  tripId: string,
  updates: {
    departureCountry?: string;
    departureCity?: string;
    receivingAddress?: string;
    departureDate?: string;
    departureFlightNumber?: string;
    receivingCutoffDate?: string;
    arrivalCountry?: string;
    arrivalCity?: string;
    arrivalDate?: string;
    arrivalFlightNumber?: string;
    totalCapacityKg?: string;
    pricePerKgRmb?: string;
    requirements?: string;
    status?: ApplicationStatus;
    adminNotes?: string;
    releaseUnpickedShipments?: boolean;
  }
): Promise<{
  trip: Trip;
  releasedCount: number;
  flaggedForManualResolutionCount: number;
}> {
  return database.transaction(async (tx) => {
    const locked = await tx.execute(
      sql`SELECT * FROM "trips" WHERE "id" = ${tripId} FOR UPDATE`
    );
    if (locked.rows.length === 0) {
      throw new DomainError("Trip not found.", 404);
    }

    const [current] = await tx
      .select()
      .from(trips)
      .where(eq(trips.id, tripId))
      .limit(1);
    if (!current) {
      throw new DomainError("Trip not found.", 404);
    }

    const nextDepartureDate = updates.departureDate ?? current.departureDate;
    const nextCutoffDate =
      updates.receivingCutoffDate ?? current.receivingCutoffDate;
    const nextArrivalDate = updates.arrivalDate ?? current.arrivalDate;

    if (nextCutoffDate > nextDepartureDate) {
      throw new DomainError(
        "Last date to receive goods must be on or before the departure date.",
        400
      );
    }
    if (nextArrivalDate < nextDepartureDate) {
      throw new DomainError(
        "Arrival date cannot be earlier than the departure date.",
        400
      );
    }

    let releasedCount = 0;
    let flaggedCount = 0;

    if (updates.status === "Failed") {
      if (updates.releaseUnpickedShipments) {
        const prePickupShipments = await tx
          .select()
          .from(shipments)
          .where(
            and(eq(shipments.tripId, tripId), eq(shipments.stage, "assigned"))
          );
        if (prePickupShipments.length > 0) {
          await tx
            .update(shipments)
            .set({
              stage: "canceled",
              canceledAt: new Date(),
              cancelReason: "Trip failed before pickup — released for reassignment",
              updatedAt: new Date(),
            })
            .where(
              and(eq(shipments.tripId, tripId), eq(shipments.stage, "assigned"))
            );
          releasedCount = prePickupShipments.length;
        }
      }

      const postPickupShipments = await tx
        .select()
        .from(shipments)
        .where(
          and(eq(shipments.tripId, tripId), eq(shipments.stage, "picked_up"))
        );
      if (postPickupShipments.length > 0) {
        await tx
          .update(shipments)
          .set({
            needsManualResolution: true,
            updatedAt: new Date(),
          })
          .where(
            and(eq(shipments.tripId, tripId), eq(shipments.stage, "picked_up"))
          );
        flaggedCount = postPickupShipments.length;
      }
    }

    const committedRows = await tx
      .select({ agreedWeightKg: shipments.agreedWeightKg })
      .from(shipments)
      .where(
        and(
          eq(shipments.tripId, tripId),
          inArray(shipments.stage, ["assigned", "picked_up", "delivered"])
        )
      );
    const committedHundredths = committedRows.reduce(
      (sum, r) => sum + parseDecimalToHundredths(r.agreedWeightKg),
      0
    );

    const nextTotalHundredths = updates.totalCapacityKg
      ? parseDecimalToHundredths(updates.totalCapacityKg)
      : parseDecimalToHundredths(current.totalCapacityKg);

    if (nextTotalHundredths < committedHundredths) {
      throw new DomainError(
        `Cannot reduce total capacity to ${hundredthsToDbString(nextTotalHundredths)} kg because ${hundredthsToDbString(committedHundredths)} kg is already committed across shipments.`,
        409,
        "CAPACITY_BELOW_COMMITTED"
      );
    }

    const nextRemainingHundredths = nextTotalHundredths - committedHundredths;
    const nextPriceHundredths = updates.pricePerKgRmb
      ? parseDecimalToHundredths(updates.pricePerKgRmb)
      : parseDecimalToHundredths(current.pricePerKgRmb);

    let nextDepartureCountry = current.departureCountry;
    let nextDepartureCountryCode = current.departureCountryCode;
    let nextArrivalCountry = current.arrivalCountry;
    let nextArrivalCountryCode = current.arrivalCountryCode;
    let nextRouteReviewRequired = current.routeReviewRequired;
    let nextRouteReviewReason = current.routeReviewReason;

    if (
      updates.departureCountry !== undefined ||
      updates.arrivalCountry !== undefined
    ) {
      const routeCheck = await validateAndResolveRoute({
        executor: tx,
        fromInput:
          updates.departureCountry ??
          current.departureCountryCode ??
          current.departureCountry,
        toInput:
          updates.arrivalCountry ??
          current.arrivalCountryCode ??
          current.arrivalCountry,
        fromField: "departureCountry",
        toField: "arrivalCountry",
      });
      if (!routeCheck.ok) {
        throw new DomainError(
          routeCheck.error,
          400,
          "INVALID_ROUTE",
          routeCheck.fieldErrors
        );
      }
      nextDepartureCountry = routeCheck.from.name;
      nextDepartureCountryCode = routeCheck.from.code;
      nextArrivalCountry = routeCheck.to.name;
      nextArrivalCountryCode = routeCheck.to.code;
      nextRouteReviewRequired = false;
      nextRouteReviewReason = null;
    }

    const [updatedTrip] = await tx
      .update(trips)
      .set({
        departureCountry: nextDepartureCountry,
        departureCountryCode: nextDepartureCountryCode,
        departureCity: updates.departureCity ?? current.departureCity,
        receivingAddress: updates.receivingAddress ?? current.receivingAddress,
        departureDate: nextDepartureDate,
        departureFlightNumber:
          updates.departureFlightNumber ?? current.departureFlightNumber,
        receivingCutoffDate: nextCutoffDate,
        arrivalCountry: nextArrivalCountry,
        arrivalCountryCode: nextArrivalCountryCode,
        arrivalCity: updates.arrivalCity ?? current.arrivalCity,
        arrivalDate: nextArrivalDate,
        arrivalFlightNumber:
          updates.arrivalFlightNumber ?? current.arrivalFlightNumber,
        totalCapacityKg: hundredthsToDbString(nextTotalHundredths),
        remainingCapacityKg: hundredthsToDbString(nextRemainingHundredths),
        pricePerKgRmb: hundredthsToDbString(nextPriceHundredths),
        requirements: updates.requirements ?? current.requirements,
        status: updates.status ?? current.status,
        routeReviewRequired: nextRouteReviewRequired,
        routeReviewReason: nextRouteReviewReason,
        adminNotes: updates.adminNotes ?? current.adminNotes,
        updatedAt: new Date(),
      })
      .where(eq(trips.id, tripId))
      .returning();

    return {
      trip: updatedTrip,
      releasedCount,
      flaggedForManualResolutionCount: flaggedCount,
    };
  });
}

export async function updateRequestAdmin(
  database: Database,
  requestId: string,
  updates: {
    pickupCountry?: string;
    pickupCity?: string;
    pickupAddress?: string;
    destinationCountry?: string;
    destinationCity?: string;
    destinationAddress?: string;
    goodsDescription?: string;
    requestedWeightKg?: string;
    status?: ApplicationStatus;
    adminNotes?: string;
  }
): Promise<DeliveryRequest> {
  return database.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(requests)
      .where(eq(requests.id, requestId))
      .limit(1);

    if (!current) {
      throw new DomainError("Request not found.", 404);
    }

    let nextPickupCountry = current.pickupCountry;
    let nextPickupCountryCode = current.pickupCountryCode;
    let nextDestinationCountry = current.destinationCountry;
    let nextDestinationCountryCode = current.destinationCountryCode;
    let nextRouteReviewRequired = current.routeReviewRequired;
    let nextRouteReviewReason = current.routeReviewReason;

    if (
      updates.pickupCountry !== undefined ||
      updates.destinationCountry !== undefined
    ) {
      const routeCheck = await validateAndResolveRoute({
        executor: tx,
        fromInput:
          updates.pickupCountry ??
          current.pickupCountryCode ??
          current.pickupCountry,
        toInput:
          updates.destinationCountry ??
          current.destinationCountryCode ??
          current.destinationCountry,
        fromField: "pickupCountry",
        toField: "destinationCountry",
      });
      if (!routeCheck.ok) {
        throw new DomainError(
          routeCheck.error,
          400,
          "INVALID_ROUTE",
          routeCheck.fieldErrors
        );
      }
      nextPickupCountry = routeCheck.from.name;
      nextPickupCountryCode = routeCheck.from.code;
      nextDestinationCountry = routeCheck.to.name;
      nextDestinationCountryCode = routeCheck.to.code;
      nextRouteReviewRequired = false;
      nextRouteReviewReason = null;
    }

    const nextWeight = updates.requestedWeightKg
      ? hundredthsToDbString(parseDecimalToHundredths(updates.requestedWeightKg))
      : current.requestedWeightKg;

    const [updated] = await tx
      .update(requests)
      .set({
        pickupCountry: nextPickupCountry,
        pickupCountryCode: nextPickupCountryCode,
        pickupCity: updates.pickupCity ?? current.pickupCity,
        pickupAddress: updates.pickupAddress ?? current.pickupAddress,
        destinationCountry: nextDestinationCountry,
        destinationCountryCode: nextDestinationCountryCode,
        destinationCity: updates.destinationCity ?? current.destinationCity,
        destinationAddress:
          updates.destinationAddress ?? current.destinationAddress,
        goodsDescription: updates.goodsDescription ?? current.goodsDescription,
        requestedWeightKg: nextWeight,
        status: updates.status ?? current.status,
        routeReviewRequired: nextRouteReviewRequired,
        routeReviewReason: nextRouteReviewReason,
        adminNotes: updates.adminNotes ?? current.adminNotes,
        updatedAt: new Date(),
      })
      .where(eq(requests.id, requestId))
      .returning();

    return updated;
  });
}

export interface RecordDeleteImpact {
  canDelete: boolean;
  blockReason: string | null;
  assignedCount: number;
  pickedUpCount: number;
  deliveredCount: number;
  canceledCount: number;
  affectedShipmentRefs: string[];
}

export interface ProfileDeleteImpact {
  canDelete: boolean;
  blockReason: string | null;
  tripsCount: number;
  requestsCount: number;
  shipmentsCount: number;
  isLastActiveAdmin: boolean;
}

export async function getDeleteImpact(
  database: Database,
  kind: "trip" | "request",
  id: string
): Promise<RecordDeleteImpact>;
export async function getDeleteImpact(
  database: Database,
  kind: "profile",
  id: string
): Promise<ProfileDeleteImpact>;
export async function getDeleteImpact(
  database: Database,
  kind: "trip" | "request" | "profile",
  id: string
): Promise<RecordDeleteImpact | ProfileDeleteImpact> {
  if (kind === "trip") {
    const linked = await database
      .select()
      .from(shipments)
      .where(eq(shipments.tripId, id));
    const assigned = linked.filter((s) => s.stage === "assigned");
    const pickedUp = linked.filter((s) => s.stage === "picked_up");
    const delivered = linked.filter((s) => s.stage === "delivered");
    const canceled = linked.filter((s) => s.stage === "canceled");

    return {
      canDelete: pickedUp.length === 0,
      blockReason:
        pickedUp.length > 0
          ? `Cannot delete trip while ${pickedUp.length} picked-up shipment(s) are still in transit.`
          : null,
      assignedCount: assigned.length,
      pickedUpCount: pickedUp.length,
      deliveredCount: delivered.length,
      canceledCount: canceled.length,
      affectedShipmentRefs: linked.map((s) => s.referenceCode),
    };
  }

  if (kind === "request") {
    const linked = await database
      .select()
      .from(shipments)
      .where(eq(shipments.requestId, id));
    const assigned = linked.filter((s) => s.stage === "assigned");
    const pickedUp = linked.filter((s) => s.stage === "picked_up");
    const delivered = linked.filter((s) => s.stage === "delivered");
    const canceled = linked.filter((s) => s.stage === "canceled");

    return {
      canDelete: pickedUp.length === 0,
      blockReason:
        pickedUp.length > 0
          ? `Cannot delete request while ${pickedUp.length} picked-up shipment(s) are in transit.`
          : null,
      assignedCount: assigned.length,
      pickedUpCount: pickedUp.length,
      deliveredCount: delivered.length,
      canceledCount: canceled.length,
      affectedShipmentRefs: linked.map((s) => s.referenceCode),
    };
  }

  // profile
  const [profile] = await database
    .select()
    .from(profiles)
    .where(eq(profiles.id, id))
    .limit(1);
  const ownedTrips = await database
    .select()
    .from(trips)
    .where(eq(trips.travelerProfileId, id));
  const ownedRequests = await database
    .select()
    .from(requests)
    .where(eq(requests.customerProfileId, id));

  const tripIds = ownedTrips.map((t) => t.id);
  const reqIds = ownedRequests.map((r) => r.id);
  const linkedShipments = [
    ...(tripIds.length > 0
      ? await database
          .select()
          .from(shipments)
          .where(inArray(shipments.tripId, tripIds))
      : []),
    ...(reqIds.length > 0
      ? await database
          .select()
          .from(shipments)
          .where(inArray(shipments.requestId, reqIds))
      : []),
  ];

  const inTransit = linkedShipments.filter((s) => s.stage === "picked_up");

  let isLastActiveAdmin = false;
  if (profile?.role === "admin" && profile.status === "active") {
    const otherAdmins = await database
      .select({ id: profiles.id })
      .from(profiles)
      .where(
        and(
          eq(profiles.role, "admin"),
          eq(profiles.status, "active"),
          ne(profiles.id, id)
        )
      );
    isLastActiveAdmin = otherAdmins.length === 0;
  }

  return {
    canDelete: !isLastActiveAdmin && inTransit.length === 0,
    blockReason: isLastActiveAdmin
      ? "Cannot delete the last active admin account."
      : inTransit.length > 0
        ? `Cannot delete account while ${inTransit.length} picked-up shipment(s) are in transit.`
        : null,
    tripsCount: ownedTrips.length,
    requestsCount: ownedRequests.length,
    shipmentsCount: linkedShipments.length,
    isLastActiveAdmin,
  };
}

export async function deleteTripSafe(database: Database, tripId: string) {
  return database.transaction(async (tx) => {
    const locked = await tx.execute(
      sql`SELECT * FROM "trips" WHERE "id" = ${tripId} FOR UPDATE`
    );
    if (locked.rows.length === 0) {
      throw new DomainError("Trip not found.", 404);
    }

    const linked = await tx
      .select()
      .from(shipments)
      .where(eq(shipments.tripId, tripId));

    const pickedUp = linked.filter((s) => s.stage === "picked_up");
    if (pickedUp.length > 0) {
      throw new DomainError(
        `Cannot delete trip while ${pickedUp.length} picked-up shipment(s) are in transit.`,
        409
      );
    }

    const assigned = linked.filter((s) => s.stage === "assigned");
    if (assigned.length > 0) {
      await tx
        .update(shipments)
        .set({
          stage: "canceled",
          canceledAt: new Date(),
          cancelReason: "Linked trip deleted by admin",
          updatedAt: new Date(),
        })
        .where(
          and(eq(shipments.tripId, tripId), eq(shipments.stage, "assigned"))
        );
    }

    // FK on shipments.tripId is ON DELETE SET NULL, preserving shipment history snapshots.
    await tx.delete(trips).where(eq(trips.id, tripId));
  });
}

export async function deleteRequestSafe(database: Database, requestId: string) {
  return database.transaction(async (tx) => {
    const locked = await tx.execute(
      sql`SELECT * FROM "requests" WHERE "id" = ${requestId} FOR UPDATE`
    );
    if (locked.rows.length === 0) {
      throw new DomainError("Request not found.", 404);
    }

    const linked = await tx
      .select()
      .from(shipments)
      .where(eq(shipments.requestId, requestId));

    const pickedUp = linked.filter((s) => s.stage === "picked_up");
    if (pickedUp.length > 0) {
      throw new DomainError(
        `Cannot delete request while ${pickedUp.length} picked-up shipment(s) are in transit.`,
        409
      );
    }

    const assigned = linked.filter((s) => s.stage === "assigned");
    for (const s of assigned) {
      if (s.tripId) {
        await tx.execute(
          sql`SELECT * FROM "trips" WHERE "id" = ${s.tripId} FOR UPDATE`
        );
      }
      await tx
        .update(shipments)
        .set({
          stage: "canceled",
          canceledAt: new Date(),
          cancelReason: "Linked request deleted by admin",
          updatedAt: new Date(),
        })
        .where(eq(shipments.id, s.id));

      if (s.tripId) {
        const [trip] = await tx
          .select()
          .from(trips)
          .where(eq(trips.id, s.tripId))
          .limit(1);
        if (trip) {
          const remainingRows = await tx
            .select({ agreedWeightKg: shipments.agreedWeightKg })
            .from(shipments)
            .where(
              and(
                eq(shipments.tripId, trip.id),
                inArray(shipments.stage, ["assigned", "picked_up", "delivered"])
              )
            );
          const totalH = parseDecimalToHundredths(trip.totalCapacityKg);
          const committedH = remainingRows.reduce(
            (sum, r) => sum + parseDecimalToHundredths(r.agreedWeightKg),
            0
          );
          await tx
            .update(trips)
            .set({
              remainingCapacityKg: hundredthsToDbString(
                Math.max(0, totalH - committedH)
              ),
              updatedAt: new Date(),
            })
            .where(eq(trips.id, trip.id));
        }
      }
    }

    // FK on shipments.requestId is ON DELETE SET NULL, preserving shipment history snapshots.
    await tx.delete(requests).where(eq(requests.id, requestId));
  });
}

export async function deleteProfileSafe(database: Database, profileId: string) {
  return database.transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(profiles)
      .where(eq(profiles.id, profileId))
      .limit(1);
    if (!target) {
      throw new DomainError("Account not found.", 404);
    }

    if (target.role === "admin" && target.status === "active") {
      const otherAdmins = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(
          and(
            eq(profiles.role, "admin"),
            eq(profiles.status, "active"),
            ne(profiles.id, profileId)
          )
        );
      if (otherAdmins.length === 0) {
        throw new DomainError(
          "Cannot delete the last active admin account.",
          409,
          "LAST_ADMIN_PROTECTED"
        );
      }
    }

    const ownedTrips = await tx
      .select()
      .from(trips)
      .where(eq(trips.travelerProfileId, profileId));
    const ownedRequests = await tx
      .select()
      .from(requests)
      .where(eq(requests.customerProfileId, profileId));

    for (const r of ownedRequests) {
      const linked = await tx
        .select()
        .from(shipments)
        .where(eq(shipments.requestId, r.id));
      if (linked.some((s) => s.stage === "picked_up")) {
        throw new DomainError(
          "Cannot delete account with picked-up shipments in transit.",
          409
        );
      }
    }

    for (const t of ownedTrips) {
      const linked = await tx
        .select()
        .from(shipments)
        .where(eq(shipments.tripId, t.id));
      if (linked.some((s) => s.stage === "picked_up")) {
        throw new DomainError(
          "Cannot delete account with picked-up shipments in transit.",
          409
        );
      }
    }

    // Cancel assigned shipments on owned requests and restore trip capacities
    for (const r of ownedRequests) {
      const assigned = await tx
        .select()
        .from(shipments)
        .where(
          and(eq(shipments.requestId, r.id), eq(shipments.stage, "assigned"))
        );
      for (const s of assigned) {
        await tx
          .update(shipments)
          .set({
            stage: "canceled",
            canceledAt: new Date(),
            cancelReason: "Customer account deleted by admin",
            updatedAt: new Date(),
          })
          .where(eq(shipments.id, s.id));
        if (s.tripId) {
          const [trip] = await tx
            .select()
            .from(trips)
            .where(eq(trips.id, s.tripId))
            .limit(1);
          if (trip) {
            const activeRows = await tx
              .select({ agreedWeightKg: shipments.agreedWeightKg })
              .from(shipments)
              .where(
                and(
                  eq(shipments.tripId, trip.id),
                  inArray(shipments.stage, ["assigned", "picked_up", "delivered"])
                )
              );
            const totalH = parseDecimalToHundredths(trip.totalCapacityKg);
            const committedH = activeRows.reduce(
              (sum, row) => sum + parseDecimalToHundredths(row.agreedWeightKg),
              0
            );
            await tx
              .update(trips)
              .set({
                remainingCapacityKg: hundredthsToDbString(
                  Math.max(0, totalH - committedH)
                ),
                updatedAt: new Date(),
              })
              .where(eq(trips.id, trip.id));
          }
        }
      }
      await tx.delete(requests).where(eq(requests.id, r.id));
    }

    for (const t of ownedTrips) {
      await tx
        .update(shipments)
        .set({
          stage: "canceled",
          canceledAt: new Date(),
          cancelReason: "Traveler account deleted by admin",
          updatedAt: new Date(),
        })
        .where(and(eq(shipments.tripId, t.id), eq(shipments.stage, "assigned")));
      await tx.delete(trips).where(eq(trips.id, t.id));
    }

    await tx.delete(profiles).where(eq(profiles.id, profileId));
    return target;
  });
}

export async function listCompatibleTripsForRequest(
  database: Database,
  request: DeliveryRequest
): Promise<
  Array<{
    trip: Trip;
    traveler: Profile;
    compatibility: TripCompatibilityResult;
  }>
> {
  const rows = await database
    .select({
      trip: trips,
      traveler: profiles,
    })
    .from(trips)
    .innerJoin(profiles, eq(trips.travelerProfileId, profiles.id))
    .orderBy(desc(trips.createdAt));

  const today = getTodayLocalDateString();

  return rows
    .map(({ trip, traveler }) => ({
      trip,
      traveler,
      compatibility: evaluateTripCompatibility(request, trip, today),
    }))
    .sort((a, b) => {
      if (a.compatibility.compatible !== b.compatibility.compatible) {
        return a.compatibility.compatible ? -1 : 1;
      }
      return b.compatibility.score - a.compatibility.score;
    });
}
