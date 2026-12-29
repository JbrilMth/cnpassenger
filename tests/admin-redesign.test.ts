import { describe, expect, it, vi } from "vitest";
import { paginateList } from "@/components/AdminPagination";
import type {
  CurrencyExchangeRequest,
  DeliveryRequest,
  Profile,
  Shipment,
  Trip,
} from "@/db/schema";
import {
  buildAdminWorkQueue,
  getRequestNextAction,
  isRequestEligibleForMatching,
  parseAdminReference,
} from "@/lib/domain/admin-queue";
import { formatExchangeSideSummary } from "@/lib/domain/format";
import {
  calculateAssignmentPreview,
  evaluateTripCompatibility,
  transitionShipmentStage,
} from "@/lib/domain/shipments";

const T1 = new Date("2026-12-04T10:00:00Z");
const T2 = new Date("2026-12-04T10:05:00Z");
const T3 = new Date("2026-12-04T10:15:00Z");

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: "prof-1",
    authUserId: "auth-1",
    email: "user@example.com",
    role: "customer",
    status: "active",
    username: "user1",
    fullName: "Test User",
    phoneCode: "+86",
    phoneNumber: "13800138000",
    phoneE164: "+8613800138000",
    whatsappSameAsPhone: true,
    whatsappCode: "+86",
    whatsappNumber: "13800138000",
    whatsappE164: "+8613800138000",
    wechatId: "wx_user1",
    createdAt: T1,
    updatedAt: T1,
    ...overrides,
  };
}

function makeExchange(
  overrides: Partial<CurrencyExchangeRequest> = {}
): CurrencyExchangeRequest {
  return {
    id: "fx-1",
    referenceCode: "FX-0001",
    idempotencyKey: null,
    sourceCurrencyCode: "MAD",
    sourceCurrencyLabel: "Moroccan dirham (MAD)",
    sourceShortLabel: "MAD",
    targetCurrencyCode: "CNY",
    targetCurrencyLabel: "Chinese yuan (RMB)",
    targetShortLabel: "RMB",
    amountOffered: "1000.00",
    amountSide: "have",
    amountCurrencyCode: "MAD",
    amountShortLabel: "MAD",
    wechatId: "wx_guest",
    whatsappCode: "+212",
    whatsappNumber: "612345678",
    whatsappE164: "+212612345678",
    phoneSameAsWhatsapp: true,
    phoneCode: "+212",
    phoneNumber: "612345678",
    phoneE164: "+212612345678",
    status: "New",
    firstContactedAt: null,
    adminNotes: "",
    createdAt: T1,
    updatedAt: T1,
    ...overrides,
  };
}

function makeRequest(
  overrides: Partial<DeliveryRequest> = {}
): DeliveryRequest {
  return {
    id: "rd-1",
    referenceCode: "RD-0001",
    idempotencyKey: null,
    customerProfileId: "cust-1",
    pickupCountry: "China",
    pickupCountryCode: "CN",
    pickupCity: "Guangzhou",
    pickupAddress: "123 Tianhe Rd",
    destinationCountry: "France",
    destinationCountryCode: "FR",
    destinationCity: "Paris",
    destinationAddress: "10 Rue de Rivoli",
    goodsDescription: "Textiles sample",
    requestedWeightKg: "13.00",
    routeReviewRequired: false,
    routeReviewReason: "",
    status: "Submitted",
    adminNotes: "",
    createdAt: T1,
    updatedAt: T1,
    ...overrides,
  };
}

function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: "ewt-1",
    referenceCode: "EWT-0001",
    idempotencyKey: null,
    travelerProfileId: "trav-1",
    departureCountry: "China",
    departureCountryCode: "CN",
    departureCity: "Guangzhou",
    receivingAddress: "Warehouse B",
    departureDate: "2026-12-20",
    departureFlightNumber: "AF101",
    receivingCutoffDate: "2099-12-15",
    arrivalCountry: "France",
    arrivalCountryCode: "FR",
    arrivalCity: "Paris",
    arrivalDate: "2026-12-21",
    arrivalFlightNumber: "AF101",
    totalCapacityKg: "20.00",
    remainingCapacityKg: "20.00",
    pricePerKgRmb: "40.00",
    requirements: "No liquids",
    routeReviewRequired: false,
    routeReviewReason: "",
    status: "Submitted",
    adminNotes: "",
    createdAt: T1,
    updatedAt: T1,
    ...overrides,
  };
}

function makeShipment(overrides: Partial<Shipment> = {}): Shipment {
  return {
    id: "shp-1",
    referenceCode: "SHP-0001",
    idempotencyKey: null,
    requestId: "rd-1",
    tripId: "ewt-1",
    requestRefSnapshot: "RD-0001",
    tripRefSnapshot: "EWT-0001",
    routeSnapshot: "Guangzhou, China → Paris, France",
    customerNameSnapshot: "Customer A",
    travelerNameSnapshot: "Traveler B",
    agreedWeightKg: "13.00",
    agreedPricePerKgRmb: "40.00",
    baseDeliveryPriceRmb: "520.00",
    stage: "assigned",
    cancelReason: null,
    needsManualResolution: false,
    resolutionNotes: "",
    assignedAt: T2,
    pickedUpAt: null,
    deliveredAt: null,
    canceledAt: null,
    updatedAt: T2,
    ...overrides,
  };
}

const TEST_ADMIN_BASE = "/cn0123456789abcdef0123456789abcdef";

describe("Admin overview work queue & counts consistency", () => {
  it("returns zero counts and empty items when caught up", () => {
    const queue = buildAdminWorkQueue({
      adminBasePath: TEST_ADMIN_BASE,
      exchanges: [],
      requestsWithCustomer: [],
      tripsWithTraveler: [],
      shipments: [],
    });

    expect(queue.counts).toEqual({
      newExchanges: 0,
      unmatchedRequests: 0,
      tripsToReview: 0,
      awaitingPickup: 0,
    });
    expect(queue.items).toEqual([]);
  });

  it("orders New currency exchanges oldest first and ignores Contacted/Completed", () => {
    const older = makeExchange({
      id: "fx-old",
      referenceCode: "FX-0001",
      createdAt: T1,
      status: "New",
      amountSide: "want",
      amountOffered: "5000.00",
      amountCurrencyCode: "CNY",
      amountShortLabel: "RMB",
    });
    const newer = makeExchange({
      id: "fx-new",
      referenceCode: "FX-0002",
      createdAt: T3,
      status: "New",
    });
    const contacted = makeExchange({
      id: "fx-contacted",
      referenceCode: "FX-0003",
      createdAt: T2,
      status: "Contacted",
    });

    const queue = buildAdminWorkQueue({
      adminBasePath: TEST_ADMIN_BASE,
      exchanges: [newer, contacted, older],
      requestsWithCustomer: [],
      tripsWithTraveler: [],
      shipments: [],
    });

    expect(queue.counts.newExchanges).toBe(2);
    expect(queue.items.map((i) => i.referenceCode)).toEqual([
      "FX-0001",
      "FX-0002",
    ]);
    expect(
      formatExchangeSideSummary({
        amountOffered: older.amountOffered,
        amountSide: older.amountSide,
        sourceShortLabel: older.sourceShortLabel,
        targetShortLabel: older.targetShortLabel,
        amountShortLabel: older.amountShortLabel,
      }).headline
    ).toBe("Wants 5,000 RMB · Pays in MAD");
  });

  it("excludes assigned requests from Unmatched requests regardless of application status and returns them if canceled before pickup", () => {
    const customer = makeProfile({ id: "cust-1", fullName: "Customer A" });
    const traveler = makeProfile({
      id: "trav-1",
      role: "traveler",
      fullName: "Traveler B",
    });
    const req = makeRequest({ id: "rd-1", status: "Submitted" });
    const trip = makeTrip({ id: "ewt-1", status: "In Process" });

    // 1. Before assignment -> Unmatched requests = 1, Next action = Open & match
    const beforeAssign = buildAdminWorkQueue({
      adminBasePath: TEST_ADMIN_BASE,
      exchanges: [],
      requestsWithCustomer: [{ request: req, customer }],
      tripsWithTraveler: [{ trip, traveler }],
      shipments: [],
    });
    expect(beforeAssign.counts.unmatchedRequests).toBe(1);
    expect(beforeAssign.counts.awaitingPickup).toBe(0);
    expect(
      getRequestNextAction({
        requestId: req.id,
        requestStatus: req.status,
        activeShipment: null,
        adminBasePath: TEST_ADMIN_BASE,
      })
    ).toMatchObject({ kind: "open_match", label: "Open & match" });

    // 2. After assignment -> req still has application status "Submitted",
    //    but leaves Unmatched requests and switches next action to Open shipment
    const activeShipment = makeShipment({ stage: "assigned" });
    const afterAssign = buildAdminWorkQueue({
      adminBasePath: TEST_ADMIN_BASE,
      exchanges: [],
      requestsWithCustomer: [{ request: req, customer }],
      tripsWithTraveler: [{ trip, traveler }],
      shipments: [activeShipment],
    });
    expect(afterAssign.counts.unmatchedRequests).toBe(0);
    expect(afterAssign.counts.awaitingPickup).toBe(1);
    expect(
      afterAssign.items.some((i) => i.kind === "deliveries")
    ).toBe(false);
    expect(
      getRequestNextAction({
        requestId: req.id,
        requestStatus: req.status,
        activeShipment,
        adminBasePath: TEST_ADMIN_BASE,
      })
    ).toEqual({
      kind: "open_shipment",
      label: "Open shipment",
      href: `${TEST_ADMIN_BASE}/shipments/shp-1`,
    });

    // 3. Canceled before pickup -> returns to Unmatched requests & Open & match
    const canceledShipment = makeShipment({
      stage: "canceled",
      canceledAt: T3,
    });
    const afterCancel = buildAdminWorkQueue({
      adminBasePath: TEST_ADMIN_BASE,
      exchanges: [],
      requestsWithCustomer: [{ request: req, customer }],
      tripsWithTraveler: [{ trip, traveler }],
      shipments: [canceledShipment],
    });
    expect(afterCancel.counts.unmatchedRequests).toBe(1);
    expect(afterCancel.counts.awaitingPickup).toBe(0);
    expect(isRequestEligibleForMatching(req.status, false)).toBe(true);
    expect(isRequestEligibleForMatching("Ended", false)).toBe(false);
    expect(isRequestEligibleForMatching("Failed", false)).toBe(false);
  });
});

describe("Delivery matching calculation & pre-pickup cancellation capacity restoration", () => {
  it("calculates exact agreed total price and remaining trip kg (13 kg x 40 RMB/kg = 520 RMB, 7 kg left)", () => {
    const req = makeRequest({ requestedWeightKg: "13.00" });
    const trip = makeTrip({
      totalCapacityKg: "20.00",
      remainingCapacityKg: "20.00",
      pricePerKgRmb: "40.00",
    });

    const compat = evaluateTripCompatibility(req, trip, "2026-12-04");
    expect(compat.compatible).toBe(true);

    const preview = calculateAssignmentPreview({
      tripRemainingKg: trip.remainingCapacityKg,
      agreedWeightKg: "13",
      agreedPricePerKgRmb: "40",
    });
    expect(preview).toEqual({
      agreedWeightKg: "13.00",
      agreedPricePerKgRmb: "40.00",
      baseDeliveryPriceRmb: "520.00",
      remainingAfterKg: "7.00",
      hasSufficientCapacity: true,
    });
  });

  it("restores trip remainingCapacityKg when canceling a shipment before pickup", async () => {
    const shipmentRow = makeShipment({
      id: "11111111-1111-4111-8111-111111111111",
      tripId: "22222222-2222-4222-8222-222222222222",
      agreedWeightKg: "13.00",
      stage: "assigned",
    });
    const tripRow = makeTrip({
      id: "22222222-2222-4222-8222-222222222222",
      totalCapacityKg: "20.00",
      remainingCapacityKg: "7.00",
    });

    let selectCount = 0;
    const mockTx = {
      execute: vi.fn(async () => ({ rows: [{ id: "locked" }] })),
      select: vi.fn(() => ({
        from: () => ({
          where: () => {
            selectCount += 1;
            if (selectCount === 1) {
              return { limit: async () => [shipmentRow] };
            }
            if (selectCount === 2) {
              return { limit: async () => [tripRow] };
            }
            // No committed shipments left after cancellation
            return Promise.resolve([]);
          },
        }),
      })),
      update: vi.fn(() => ({
        set: (vals: Record<string, unknown>) => ({
          where: () => ({
            returning: async () => {
              if ("stage" in vals) {
                return [{ ...shipmentRow, ...vals }];
              }
              return [{ ...tripRow, ...vals }];
            },
          }),
        }),
      })),
    };

    const mockDb = {
      transaction: async (fn: (tx: typeof mockTx) => Promise<unknown>) =>
        fn(mockTx),
    } as unknown as Parameters<typeof transitionShipmentStage>[0];

    const result = await transitionShipmentStage(mockDb, {
      shipmentId: shipmentRow.id,
      action: "cancel_before_pickup",
      cancelReason: "Customer changed schedule",
    });

    expect(result.shipment.stage).toBe("canceled");
    expect(result.trip?.remainingCapacityKg).toBe("20.00");
  });
});

describe("Reference lookup & authorization", () => {
  it("normalizes RD, EWT, SHP, and FX references and rejects invalid formats", () => {
    expect(parseAdminReference("RD-0001")).toEqual({
      kind: "request",
      normalized: "RD-0001",
    });
    expect(parseAdminReference("ewt12")).toEqual({
      kind: "trip",
      normalized: "EWT-0012",
    });
    expect(parseAdminReference("shp-3")).toEqual({
      kind: "shipment",
      normalized: "SHP-0003",
    });
    expect(parseAdminReference("fx0009")).toEqual({
      kind: "exchange",
      normalized: "FX-0009",
    });
    expect(parseAdminReference("INVALID")).toBeNull();
  });

  it("blocks non-admin callers on GET /api/admin/lookup and GET /api/admin/shipments/[id]", async () => {
    vi.resetModules();
    vi.doMock("@/lib/auth/session", () => ({
      requireAdminApi: vi.fn(async () => ({
        ok: false,
        response: new Response(
          JSON.stringify({
            error: "You do not have permission for this resource.",
          }),
          { status: 403 }
        ),
      })),
    }));

    const lookupRoute = await import("@/app/api/admin/lookup/route");
    const shipmentDetailRoute = await import(
      "@/app/api/admin/shipments/[id]/route"
    );

    const r1 = await lookupRoute.GET(
      new Request("http://localhost/api/admin/lookup?ref=RD-0001")
    );
    expect(r1.status).toBe(403);

    const r2 = await shipmentDetailRoute.GET(
      new Request("http://localhost/api/admin/shipments/abc"),
      {
        params: Promise.resolve({
          id: "11111111-1111-4111-8111-111111111111",
        }),
      }
    );
    expect(r2.status).toBe(403);

    vi.doUnmock("@/lib/auth/session");
  });
});

describe("Admin pagination helper", () => {
  it("slices items cleanly and clamps out-of-range page numbers", () => {
    const items = Array.from({ length: 25 }, (_, i) => i + 1);
    const p1 = paginateList(items, "1", 20);
    expect(p1.page).toBe(1);
    expect(p1.totalPages).toBe(2);
    expect(p1.startIndex).toBe(1);
    expect(p1.endIndex).toBe(20);
    expect(p1.pageItems).toHaveLength(20);

    const p2 = paginateList(items, "99", 20);
    expect(p2.page).toBe(2);
    expect(p2.startIndex).toBe(21);
    expect(p2.endIndex).toBe(25);
    expect(p2.pageItems).toEqual([21, 22, 23, 24, 25]);
  });
});

describe("Rendered admin views (isolated SSR HTML checks)", () => {
  it("renders AdminShell layout, empty overview, populated work queue, and delivery matching states", async () => {
    vi.resetModules();
    vi.doMock("next/navigation", () => ({
      usePathname: () => TEST_ADMIN_BASE,
      useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
      useSearchParams: () => new URLSearchParams(),
    }));
    vi.doMock("@/lib/auth/client", () => ({
      authClient: { signOut: vi.fn() },
    }));

    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { AdminShell } = await import("@/components/AdminShell");
    const { AdminOverviewClient } = await import(
      "@/components/AdminOverviewClient"
    );
    const { AdminRequestDetailClient } = await import(
      "@/components/AdminRequestDetailClient"
    );

    const adminProfile = makeProfile({
      id: "admin-1",
      role: "admin",
      fullName: "Site Owner",
      username: "owner",
    });

    // 1. Empty overview inside AdminShell
    const ShellComp = AdminShell as React.ComponentType<{
      profile: Profile;
      adminBasePath: string;
      children?: React.ReactNode;
    }>;
    const emptyHtml = renderToStaticMarkup(
      React.createElement(
        ShellComp,
        { profile: adminProfile, adminBasePath: TEST_ADMIN_BASE },
        React.createElement(AdminOverviewClient, {
          initialItems: [],
          manualShipments: [],
          adminBasePath: TEST_ADMIN_BASE,
        })
      )
    );
    expect(emptyHtml).toContain("CNPassengers");
    expect(emptyHtml).toContain("Find by reference");
    expect(emptyHtml).toContain("Delivery requests");
    expect(emptyHtml).toContain("Traveler trips");
    expect(emptyHtml).toContain("Currency exchange");
    expect(emptyHtml).toContain("Countries");
    expect(emptyHtml).toContain("Accounts");
    expect(emptyHtml).toContain("You’re all caught up.");

    // 2. Populated overview queue (exchange, unmatched delivery, trip review, awaiting pickup)
    const cust = makeProfile({ id: "c1", fullName: "Nadia" });
    const trav = makeProfile({
      id: "t1",
      role: "traveler",
      fullName: "Youssef",
    });
    const ex = makeExchange({
      id: "fx-9",
      referenceCode: "FX-0009",
      amountSide: "want",
      amountOffered: "5000.00",
      amountCurrencyCode: "CNY",
      amountShortLabel: "RMB",
    });
    const rd = makeRequest({ id: "rd-9", referenceCode: "RD-0009" });
    const ewt = makeTrip({
      id: "ewt-9",
      referenceCode: "EWT-0009",
      status: "Submitted",
    });
    const shp = makeShipment({
      id: "shp-9",
      referenceCode: "SHP-0009",
      requestId: "rd-other",
    });
    const queue = buildAdminWorkQueue({
      adminBasePath: TEST_ADMIN_BASE,
      exchanges: [ex],
      requestsWithCustomer: [{ request: rd, customer: cust }],
      tripsWithTraveler: [{ trip: ewt, traveler: trav }],
      shipments: [shp],
    });

    const populatedOverviewHtml = renderToStaticMarkup(
      React.createElement(AdminOverviewClient, {
        initialItems: queue.items,
        manualShipments: [],
        adminBasePath: TEST_ADMIN_BASE,
      })
    );
    expect(populatedOverviewHtml).toContain("Request or route");
    expect(populatedOverviewHtml).toContain("Next action");
    expect(populatedOverviewHtml).toContain("Wants 5,000 RMB · Pays in MAD");
    expect(populatedOverviewHtml).toContain("Contact guest");
    expect(populatedOverviewHtml).toContain("Open &amp; match");
    expect(populatedOverviewHtml).toContain("Review trip");
    expect(populatedOverviewHtml).toContain("Open shipment");

    // 3. Delivery matching screen: unmatched with 2 compatible trips
    const trip1 = makeTrip({
      id: "t-1",
      referenceCode: "EWT-0001",
      remainingCapacityKg: "20.00",
      pricePerKgRmb: "40.00",
    });
    const trip2 = makeTrip({
      id: "t-2",
      referenceCode: "EWT-0002",
      remainingCapacityKg: "18.00",
      pricePerKgRmb: "45.00",
    });
    const unmatchedReqHtml = renderToStaticMarkup(
      React.createElement(AdminRequestDetailClient, {
        initialRequest: rd,
        customer: cust,
        initialShipments: [],
        initialCompatibleTrips: [
          {
            trip: trip1,
            traveler: trav,
            compatibility: evaluateTripCompatibility(rd, trip1, "2026-12-04"),
          },
          {
            trip: trip2,
            traveler: trav,
            compatibility: evaluateTripCompatibility(rd, trip2, "2026-12-04"),
          },
        ],
        initialDeleteImpact: {
          canDelete: true,
          blockReason: null,
          assignedCount: 0,
          pickedUpCount: 0,
          deliveredCount: 0,
          canceledCount: 0,
          affectedShipmentRefs: [],
        },
        returnTo: `${TEST_ADMIN_BASE}/requests`,
        adminBasePath: TEST_ADMIN_BASE,
      })
    );
    expect(unmatchedReqHtml).toContain("Contact customer");
    expect(unmatchedReqHtml).toContain("Contact traveler");
    expect(unmatchedReqHtml).toContain("Compatible");
    expect(unmatchedReqHtml).toContain("Compare and switch trips");
    expect(unmatchedReqHtml).toContain("13 kg × 40 RMB/kg = 520 RMB");
    expect(unmatchedReqHtml).toContain("7 kg would remain.");
    expect(unmatchedReqHtml).toContain("Confirm assignment");

    // 4. Delivery request with active shipment: hides assignment confirmation and links to active shipment
    const assignedReqHtml = renderToStaticMarkup(
      React.createElement(AdminRequestDetailClient, {
        initialRequest: rd,
        customer: cust,
        initialShipments: [makeShipment({ id: "shp-active", requestId: rd.id })],
        initialCompatibleTrips: [
          {
            trip: trip1,
            traveler: trav,
            compatibility: evaluateTripCompatibility(rd, trip1, "2026-12-04"),
          },
        ],
        initialDeleteImpact: {
          canDelete: true,
          blockReason: null,
          assignedCount: 1,
          pickedUpCount: 0,
          deliveredCount: 0,
          canceledCount: 0,
          affectedShipmentRefs: ["SHP-0001"],
        },
        returnTo: `${TEST_ADMIN_BASE}/requests`,
        adminBasePath: TEST_ADMIN_BASE,
      })
    );
    expect(assignedReqHtml).toContain(`${TEST_ADMIN_BASE}/shipments/shp-active`);
    expect(assignedReqHtml).toContain("Open shipment");
    expect(assignedReqHtml).not.toContain("Confirm assignment");

    vi.doUnmock("next/navigation");
    vi.doUnmock("@/lib/auth/client");
  });
});
