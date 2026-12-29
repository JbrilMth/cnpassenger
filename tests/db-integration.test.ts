import { config } from "dotenv";
import { Pool } from "@neondatabase/serverless";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import { afterAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import {
  assignRequestToTrip,
  createRequestRecord,
  createTripRecord,
  DomainError,
  transitionShipmentStage,
  updateTripAdmin,
} from "@/lib/domain/shipments";

config({ path: ".env.local" });

// Run DB integration tests only against an explicit isolated TEST_DATABASE_URL branch so the configured database stays untouched.
const dbUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!dbUrl)("PostgreSQL transactional shipment & kg accounting", () => {
  const pool = dbUrl ? new Pool({ connectionString: dbUrl }) : null;
  const testDb = pool ? drizzle({ client: pool, schema }) : null;
  const createdProfileIds: string[] = [];
  const createdTripIds: string[] = [];
  const createdRequestIds: string[] = [];

  afterAll(async () => {
    if (testDb && pool) {
      if (createdTripIds.length > 0) {
        await testDb
          .delete(schema.shipments)
          .where(inArray(schema.shipments.tripId, createdTripIds))
          .catch(() => {});
      }
      if (createdRequestIds.length > 0) {
        await testDb
          .delete(schema.shipments)
          .where(inArray(schema.shipments.requestId, createdRequestIds))
          .catch(() => {});
      }
      for (const pid of createdProfileIds) {
        await testDb
          .delete(schema.requests)
          .where(eq(schema.requests.customerProfileId, pid))
          .catch(() => {});
        await testDb
          .delete(schema.trips)
          .where(eq(schema.trips.travelerProfileId, pid))
          .catch(() => {});
        await testDb
          .delete(schema.profiles)
          .where(eq(schema.profiles.id, pid))
          .catch(() => {});
      }
      await pool.end();
    }
  });

  it("enforces atomic capacity updates, cancellation recovery, delivery retention, and concurrent booking safety", async () => {
    if (!testDb) return;

    const suffix = Date.now().toString();
    const [traveler] = await testDb
      .insert(schema.profiles)
      .values({
        authUserId: `test-trav-${suffix}`,
        email: `trav-${suffix}@example.com`,
        username: `trav_${suffix}`,
        fullName: "Test Traveler",
        phoneCode: "+86",
        phoneNumber: "13800138001",
        phoneE164: "+8613800138001",
        whatsappSameAsPhone: true,
        whatsappCode: "+86",
        whatsappNumber: "13800138001",
        whatsappE164: "+8613800138001",
        wechatId: `wx_t_${suffix}`,
        role: "traveler",
      })
      .returning();
    createdProfileIds.push(traveler.id);

    const [customer] = await testDb
      .insert(schema.profiles)
      .values({
        authUserId: `test-cust-${suffix}`,
        email: `cust-${suffix}@example.com`,
        username: `cust_${suffix}`,
        fullName: "Test Customer",
        phoneCode: "+212",
        phoneNumber: "661000001",
        phoneE164: "+212661000001",
        whatsappSameAsPhone: true,
        whatsappCode: "+212",
        whatsappNumber: "661000001",
        whatsappE164: "+212661000001",
        wechatId: `wx_c_${suffix}`,
        role: "customer",
      })
      .returning();
    createdProfileIds.push(customer.id);

    const trip = await createTripRecord(testDb, {
      travelerProfileId: traveler.id,
      departureCountry: "China",
      departureCity: "Guangzhou",
      receivingAddress: "Test Address 1",
      departureDate: "2027-01-15",
      departureFlightNumber: "CZ348",
      receivingCutoffDate: "2027-01-14",
      arrivalCountry: "Morocco",
      arrivalCity: "Casablanca",
      arrivalDate: "2027-01-16",
      arrivalFlightNumber: "CZ348",
      totalCapacityKg: "20",
      pricePerKgRmb: "80",
      requirements: "No liquids",
    });
    createdTripIds.push(trip.id);

    const req1 = await createRequestRecord(testDb, {
      customerProfileId: customer.id,
      pickupCountry: "China",
      pickupCity: "Guangzhou",
      pickupAddress: "Pickup 1",
      destinationCountry: "Morocco",
      destinationCity: "Casablanca",
      destinationAddress: "Dest 1",
      goodsDescription: "Electronics",
      requestedWeightKg: "6",
    });
    createdRequestIds.push(req1.id);

    const req2 = await createRequestRecord(testDb, {
      customerProfileId: customer.id,
      pickupCountry: "China",
      pickupCity: "Guangzhou",
      pickupAddress: "Pickup 2",
      destinationCountry: "Morocco",
      destinationCity: "Casablanca",
      destinationAddress: "Dest 2",
      goodsDescription: "Samples",
      requestedWeightKg: "4",
    });
    createdRequestIds.push(req2.id);

    const a1 = await assignRequestToTrip(testDb, {
      requestId: req1.id,
      tripId: trip.id,
      agreedWeightKg: "6",
      agreedPricePerKgRmb: "80",
      todayDate: "2027-01-01",
    });
    expect(a1.shipment.baseDeliveryPriceRmb).toBe("480.00");
    expect(a1.trip.remainingCapacityKg).toBe("14.00");

    const a2 = await assignRequestToTrip(testDb, {
      requestId: req2.id,
      tripId: trip.id,
      agreedWeightKg: "4",
      agreedPricePerKgRmb: "80",
      todayDate: "2027-01-01",
    });
    expect(a2.trip.remainingCapacityKg).toBe("10.00");

    const canceled = await transitionShipmentStage(testDb, {
      shipmentId: a1.shipment.id,
      action: "cancel_before_pickup",
    });
    expect(canceled.trip?.remainingCapacityKg).toBe("16.00");

    await transitionShipmentStage(testDb, {
      shipmentId: a2.shipment.id,
      action: "mark_picked_up",
    });
    const delivered = await transitionShipmentStage(testDb, {
      shipmentId: a2.shipment.id,
      action: "mark_delivered",
    });
    expect(delivered.trip?.remainingCapacityKg).toBe("16.00");

    await expect(
      updateTripAdmin(testDb, trip.id, { totalCapacityKg: "3" })
    ).rejects.toThrow(DomainError);

    const req3 = await createRequestRecord(testDb, {
      customerProfileId: customer.id,
      pickupCountry: "China",
      pickupCity: "Guangzhou",
      pickupAddress: "Pickup 3",
      destinationCountry: "Morocco",
      destinationCity: "Casablanca",
      destinationAddress: "Dest 3",
      goodsDescription: "Box 3",
      requestedWeightKg: "10",
    });
    createdRequestIds.push(req3.id);
    const req4 = await createRequestRecord(testDb, {
      customerProfileId: customer.id,
      pickupCountry: "China",
      pickupCity: "Guangzhou",
      pickupAddress: "Pickup 4",
      destinationCountry: "Morocco",
      destinationCity: "Casablanca",
      destinationAddress: "Dest 4",
      goodsDescription: "Box 4",
      requestedWeightKg: "10",
    });
    createdRequestIds.push(req4.id);

    const results = await Promise.allSettled([
      assignRequestToTrip(testDb, {
        requestId: req3.id,
        tripId: trip.id,
        agreedWeightKg: "10",
        agreedPricePerKgRmb: "80",
        todayDate: "2027-01-01",
      }),
      assignRequestToTrip(testDb, {
        requestId: req4.id,
        tripId: trip.id,
        agreedWeightKg: "10",
        agreedPricePerKgRmb: "80",
        todayDate: "2027-01-01",
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
  }, 30_000);
});
