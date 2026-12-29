import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  CurrencyExchangeRequest,
  DeliveryRequest,
  Profile,
  Shipment,
  Trip,
} from "@/db/schema";
import { buildAdminWorkQueue } from "@/lib/domain/admin-queue";

const NOW = new Date("2026-12-06T08:00:00Z");

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: "prof-1",
    authUserId: "auth-1",
    email: "member@example.com",
    role: "customer",
    status: "active",
    username: "member1",
    fullName: "Member One",
    phoneCode: "+86",
    phoneNumber: "13800138000",
    phoneE164: "+8613800138000",
    whatsappSameAsPhone: true,
    whatsappCode: "+86",
    whatsappNumber: "13800138000",
    whatsappE164: "+8613800138000",
    wechatId: "wx_member",
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function makeExchange(
  overrides: Partial<CurrencyExchangeRequest> = {}
): CurrencyExchangeRequest {
  return {
    id: "fx-1",
    referenceCode: "FX-0042",
    idempotencyKey: null,
    sourceCurrencyCode: "MAD",
    sourceCurrencyLabel: "Moroccan dirham (MAD)",
    sourceShortLabel: "MAD",
    targetCurrencyCode: "CNY",
    targetCurrencyLabel: "Chinese yuan (RMB)",
    targetShortLabel: "RMB",
    amountOffered: "1250.50",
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
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function makeShipment(overrides: Partial<Shipment> = {}): Shipment {
  return {
    id: "shp-1",
    referenceCode: "SHP-0010",
    idempotencyKey: null,
    requestId: "rd-1",
    tripId: "ewt-1",
    requestRefSnapshot: "RD-0010",
    tripRefSnapshot: "EWT-0010",
    routeSnapshot: "Shanghai, China → Casablanca, Morocco",
    customerNameSnapshot: "Nadia",
    travelerNameSnapshot: "Youssef",
    agreedWeightKg: "5.50",
    agreedPricePerKgRmb: "60.00",
    baseDeliveryPriceRmb: "330.00",
    stage: "assigned",
    cancelReason: null,
    needsManualResolution: false,
    resolutionNotes: "",
    assignedAt: NOW,
    pickedUpAt: null,
    deliveredAt: null,
    canceledAt: null,
    updatedAt: NOW,
    ...overrides,
  };
}

function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: "ewt-1",
    referenceCode: "EWT-0010",
    idempotencyKey: null,
    travelerProfileId: "trav-1",
    departureCountry: "China",
    departureCountryCode: "CN",
    departureCity: "Shanghai",
    receivingAddress: "88 Pudong Ave",
    departureDate: "2026-12-20",
    departureFlightNumber: "MU553",
    receivingCutoffDate: "2026-12-17",
    arrivalCountry: "France",
    arrivalCountryCode: "FR",
    arrivalCity: "Paris",
    arrivalDate: "2026-12-21",
    arrivalFlightNumber: "MU553",
    totalCapacityKg: "20.00",
    remainingCapacityKg: "14.50",
    pricePerKgRmb: "60.00",
    requirements: "No liquids",
    routeReviewRequired: false,
    routeReviewReason: "",
    status: "Submitted",
    adminNotes: "",
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function makeRequest(
  overrides: Partial<DeliveryRequest> = {}
): DeliveryRequest {
  return {
    id: "rd-1",
    referenceCode: "RD-0010",
    idempotencyKey: null,
    customerProfileId: "cust-1",
    pickupCountry: "China",
    pickupCountryCode: "CN",
    pickupCity: "Shanghai",
    pickupAddress: "12 Nanjing Rd",
    destinationCountry: "France",
    destinationCountryCode: "FR",
    destinationCity: "Paris",
    destinationAddress: "5 Rue de la Paix",
    goodsDescription: "Winter jacket",
    requestedWeightKg: "2.50",
    routeReviewRequired: false,
    routeReviewReason: "",
    status: "Submitted",
    adminNotes: "",
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

describe("Unified auth, customer, traveler, and admin design-system flows", () => {
  it("renders unified auth step indicators and preserves route destination context", async () => {
    vi.doMock("next/navigation", () => ({
      useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
    }));
    vi.doMock("@/lib/auth/client-exports", () => ({
      authClient: {
        emailOtp: { sendVerificationOtp: vi.fn() },
        signIn: { emailOtp: vi.fn() },
        signOut: vi.fn(),
      },
      isAuthError: () => false,
    }));

    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { AuthEmailOtpForm } = await import("@/components/AuthEmailOtpForm");
    const { OnboardingProfileForm } = await import(
      "@/components/OnboardingProfileForm"
    );
    const { describeAuthDestination } = await import("@/components/AuthShell");

    expect(describeAuthDestination("/customer/apply?from=CN&to=FR")).toBe(
      "Continue to your delivery request (CN → FR)"
    );
    expect(describeAuthDestination("/traveler/apply")).toBe(
      "Continue to add your trip"
    );

    const registerHtml = renderToStaticMarkup(
      React.createElement(AuthEmailOtpForm, {
        mode: "register",
        initialRole: "customer",
        nextPath: "/customer/apply?from=CN&to=FR",
        authConfigured: true,
      })
    );
    expect(registerHtml).toContain("Account setup progress");
    expect(registerHtml).toContain("Email");
    expect(registerHtml).toContain("Verify code");
    expect(registerHtml).toContain("Profile");
    expect(registerHtml).toContain(
      "Continue to your delivery request (CN → FR)"
    );

    const onboardingHtml = renderToStaticMarkup(
      React.createElement(OnboardingProfileForm, {
        email: "sender@example.com",
        initialRole: "customer",
        nextPath: "/customer/apply?from=CN&to=FR",
      })
    );
    expect(onboardingHtml).toContain("Profile");
    expect(onboardingHtml).toContain(
      "Next step: Continue to your delivery request (CN → FR)"
    );
  });

  it("organizes traveler form starting with Flight & route before Receiving & deadline and Kilos/rate", async () => {
    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { TravelerApplicationForm } = await import(
      "@/components/TravelerApplicationForm"
    );
    const { CustomerApplicationForm } = await import(
      "@/components/CustomerApplicationForm"
    );

    const travelerHtml = renderToStaticMarkup(
      React.createElement(TravelerApplicationForm, {
        partnerCountries: [{ code: "FR", name: "France" }],
      })
    );
    const step1Idx = travelerHtml.indexOf("Flight &amp; route");
    const step2Idx = travelerHtml.indexOf("Receiving &amp; deadline");
    const step3Idx = travelerHtml.indexOf("Kilos, rate &amp; review");
    expect(step1Idx).toBeGreaterThan(-1);
    expect(step2Idx).toBeGreaterThan(step1Idx);
    expect(step3Idx).toBeGreaterThan(step2Idx);
    expect(travelerHtml).toContain("1. Flight and route");
    expect(travelerHtml).toContain("Departure flight date (local)");
    expect(travelerHtml).toContain("Arrival flight date (local)");

    const customerHtml = renderToStaticMarkup(
      React.createElement(CustomerApplicationForm, {
        partnerCountries: [{ code: "FR", name: "France" }],
        initialPickupCountry: "CN",
        initialDestinationCountry: "FR",
      })
    );
    expect(customerHtml).toContain("Pickup");
    expect(customerHtml).toContain("Destination");
    expect(customerHtml).toContain("Item details");
    expect(customerHtml).toContain(">kg<");
  });

  it("distinguishes admin overview loadError from caught-up state, collapses zero-work categories, and makes Has vs Wants to receive explicit", async () => {
    vi.doMock("next/navigation", () => ({
      useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
    }));

    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { AdminOverviewClient } = await import(
      "@/components/AdminOverviewClient"
    );
    const { AdminCurrencyExchangeClient } = await import(
      "@/components/AdminCurrencyExchangeClient"
    );
    const { AdminCurrencyExchangeDetailClient } = await import(
      "@/components/AdminCurrencyExchangeDetailClient"
    );
    const { AdminShipmentDetailClient } = await import(
      "@/components/AdminShipmentDetailClient"
    );
    const { AdminTripDetailClient } = await import(
      "@/components/AdminTripDetailClient"
    );

    const testAdminBase = "/cn0123456789abcdef0123456789abcdef";

    // 1. Load error on Overview must not render "You're all caught up."
    const errorHtml = renderToStaticMarkup(
      React.createElement(AdminOverviewClient, {
        initialItems: [],
        manualShipments: [],
        loadError: true,
        adminBasePath: testAdminBase,
      })
    );
    expect(errorHtml).toContain(
      "We couldn’t load the admin work queue right now."
    );
    expect(errorHtml).toContain("Try again");
    expect(errorHtml).not.toContain("You’re all caught up.");

    // 2. All-zero Overview collapses categories into one compact bar
    const emptyHtml = renderToStaticMarkup(
      React.createElement(AdminOverviewClient, {
        initialItems: [],
        manualShipments: [],
        adminBasePath: testAdminBase,
      })
    );
    expect(emptyHtml).toContain("All queues clear (0 pending):");
    expect(emptyHtml).toContain("You’re all caught up.");

    // 3. Partial work Overview renders active card and collapses zero categories + Has / Wants to receive badges
    const exHave = makeExchange({
      id: "fx-h",
      referenceCode: "FX-0101",
      amountSide: "have",
      amountOffered: "1250.50",
    });
    const exWant = makeExchange({
      id: "fx-w",
      referenceCode: "FX-0102",
      amountSide: "want",
      amountOffered: "3500.25",
      amountCurrencyCode: "CNY",
      amountShortLabel: "RMB",
    });
    const queue = buildAdminWorkQueue({
      adminBasePath: testAdminBase,
      exchanges: [exHave, exWant],
      requestsWithCustomer: [],
      tripsWithTraveler: [],
      shipments: [],
    });
    const partialHtml = renderToStaticMarkup(
      React.createElement(AdminOverviewClient, {
        initialItems: queue.items,
        manualShipments: [],
        adminBasePath: testAdminBase,
      })
    );
    expect(partialHtml).toContain("No pending items (0):");
    expect(partialHtml).toContain("Has");
    expect(partialHtml).toContain("Wants to receive");
    expect(partialHtml).toContain("1,250.5 MAD");
    expect(partialHtml).toContain("3,500.25 RMB");

    // 4. Exchange queue & detail preserve explicit Has vs Wants to receive and Private admin notes
    const fxListHtml = renderToStaticMarkup(
      React.createElement(AdminCurrencyExchangeClient, {
        initialRequests: [exHave, exWant],
        initialCurrencies: [],
        adminBasePath: testAdminBase,
      })
    );
    expect(fxListHtml).toContain("Has");
    expect(fxListHtml).toContain("Wants to receive");

    const fxDetailHtml = renderToStaticMarkup(
      React.createElement(AdminCurrencyExchangeDetailClient, {
        initialRequest: exWant,
        adminBasePath: testAdminBase,
      })
    );
    expect(fxDetailHtml).toContain("Wants to receive");
    expect(fxDetailHtml).toContain("Private admin notes");

    // 5. Shipment detail & Trip detail consistently use "Private admin notes"
    const shipmentDetailHtml = renderToStaticMarkup(
      React.createElement(AdminShipmentDetailClient, {
        initialShipment: makeShipment(),
        initialRequest: makeRequest(),
        customer: makeProfile({ fullName: "Nadia" }),
        initialTrip: makeTrip(),
        traveler: makeProfile({ role: "traveler", fullName: "Youssef" }),
        returnTo: `${testAdminBase}/shipments`,
        adminBasePath: testAdminBase,
      })
    );
    expect(shipmentDetailHtml).toContain("Private admin notes");
    expect(shipmentDetailHtml).toContain("SHP-0010");

    const tripDetailHtml = renderToStaticMarkup(
      React.createElement(AdminTripDetailClient, {
        initialTrip: makeTrip(),
        traveler: makeProfile({ role: "traveler", fullName: "Youssef" }),
        initialShipments: [makeShipment()],
        initialDeleteImpact: {
          canDelete: true,
          blockReason: null,
          assignedCount: 1,
          pickedUpCount: 0,
          deliveredCount: 0,
          canceledCount: 0,
        },
        returnTo: `${testAdminBase}/trips`,
        adminBasePath: testAdminBase,
      })
    );
    expect(tripDetailHtml).toContain("Private admin notes");
    expect(tripDetailHtml).toContain("Confirm delete EWT-0010");
  });
});
