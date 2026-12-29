import { describe, expect, it, vi } from "vitest";
import {
  computeArrivalOnDepartureChange,
  getArrivalCountryOptions,
  HOME_COUNTRY,
  resolveCountryDisplayName,
} from "@/components/RouteCountryFields";
import type { Country } from "@/db/schema";
import { validateRouteAgainstCountries } from "@/lib/domain/routes";
import {
  assignRequestToTrip,
  DomainError,
  evaluateTripCompatibility,
} from "@/lib/domain/shipments";
import { requestCreateSchema, tripCreateSchema } from "@/lib/validation/schemas";

const NOW = new Date("2026-12-03T00:00:00Z");

function makeCountry(
  code: string,
  name: string,
  opts?: { isHome?: boolean; enabled?: boolean }
): Country {
  return {
    code,
    name,
    isHome: opts?.isHome ?? false,
    enabled: opts?.enabled ?? true,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

describe("Shared route validator (China-anchored rule)", () => {
  const countriesList: Country[] = [
    makeCountry("CN", "China", { isHome: true, enabled: true }),
    makeCountry("FR", "France", { enabled: true }),
    makeCountry("DE", "Germany", { enabled: true }),
    makeCountry("MA", "Morocco", { enabled: false }),
  ];

  it("accepts China -> enabled France", () => {
    const res = validateRouteAgainstCountries({
      fromInput: "CN",
      toInput: "FR",
      countriesList,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.from.code).toBe("CN");
      expect(res.to.code).toBe("FR");
    }
  });

  it("accepts enabled France -> China", () => {
    const res = validateRouteAgainstCountries({
      fromInput: "FR",
      toInput: "CN",
      countriesList,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.from.code).toBe("FR");
      expect(res.to.code).toBe("CN");
    }
  });

  it("rejects France -> Germany even when both are enabled", () => {
    const res = validateRouteAgainstCountries({
      fromInput: "FR",
      toInput: "DE",
      countriesList,
    });
    expect(res.ok).toBe(false);
  });

  it("rejects China -> China and France -> France", () => {
    const cnCn = validateRouteAgainstCountries({
      fromInput: "CN",
      toInput: "CN",
      countriesList,
    });
    expect(cnCn.ok).toBe(false);

    const frFr = validateRouteAgainstCountries({
      fromInput: "FR",
      toInput: "FR",
      countriesList,
    });
    expect(frFr.ok).toBe(false);
  });

  it("rejects China -> disabled or unknown country", () => {
    const disabledRes = validateRouteAgainstCountries({
      fromInput: "CN",
      toInput: "MA",
      countriesList,
    });
    expect(disabledRes.ok).toBe(false);

    const unknownRes = validateRouteAgainstCountries({
      fromInput: "CN",
      toInput: "JP",
      countriesList,
    });
    expect(unknownRes.ok).toBe(false);
  });

  it("rejects all routes when no partner countries are enabled", () => {
    const onlyHome = [makeCountry("CN", "China", { isHome: true, enabled: true })];
    const res = validateRouteAgainstCountries({
      fromInput: "CN",
      toInput: "FR",
      countriesList: onlyHome,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain("No international routes are available yet");
    }
  });
});

describe("Form country selector & city behavior", () => {
  it("updates available selections when countries are enabled or disabled", () => {
    const initialPartners = [{ code: "FR", name: "France" }];
    // China departure shows only enabled partners
    expect(
      getArrivalCountryOptions("CN", HOME_COUNTRY, initialPartners).map(
        (c) => c.code
      )
    ).toEqual(["FR"]);

    // Partner departure auto-selects China
    expect(computeArrivalOnDepartureChange("FR", "", initialPartners)).toBe(
      "CN"
    );
    expect(
      getArrivalCountryOptions("FR", HOME_COUNTRY, initialPartners).map(
        (c) => c.code
      )
    ).toEqual(["CN"]);

    // Switching departure from FR to CN clears invalid CN arrival
    expect(computeArrivalOnDepartureChange("CN", "CN", initialPartners)).toBe(
      ""
    );

    // Newly enabled Germany appears in arrival options
    const expandedPartners = [
      { code: "FR", name: "France" },
      { code: "DE", name: "Germany" },
    ];
    expect(
      getArrivalCountryOptions("CN", HOME_COUNTRY, expandedPartners).map(
        (c) => c.code
      )
    ).toEqual(["FR", "DE"]);

    // Disabling France removes it from new selections while historical name still renders
    const afterDisable = [{ code: "DE", name: "Germany" }];
    expect(
      getArrivalCountryOptions("CN", HOME_COUNTRY, afterDisable).map(
        (c) => c.code
      )
    ).toEqual(["DE"]);
    expect(
      resolveCountryDisplayName("France", HOME_COUNTRY, afterDisable)
    ).toBe("France");
  });

  it("preserves free-text city inputs on both forms", () => {
    expect(
      tripCreateSchema.safeParse({
        departureCountry: "CN",
        departureCity: "Yiwu",
        receivingAddress: "Futian District Building 3",
        departureDate: "2027-02-15",
        departureFlightNumber: "AF111",
        receivingCutoffDate: "2027-02-14",
        arrivalCountry: "FR",
        arrivalCity: "Saint-Denis",
        arrivalDate: "2027-02-16",
        arrivalFlightNumber: "AF111",
        totalCapacityKg: "15",
        pricePerKgRmb: "90",
        requirements: "",
      }).success
    ).toBe(true);

    expect(
      requestCreateSchema.safeParse({
        pickupCountry: "FR",
        pickupCity: "Lyon",
        pickupAddress: "14 Rue de la Republique",
        destinationCountry: "CN",
        destinationCity: "Hangzhou",
        destinationAddress: "West Lake District 88",
        goodsDescription: "Boxed gifts",
        requestedWeightKg: "5.5",
      }).success
    ).toBe(true);
  });
});

describe("Opposite-direction trip and request matching", () => {
  it("never matches a China -> France request to a France -> China trip", () => {
    const req = {
      pickupCountry: "China",
      pickupCountryCode: "CN",
      pickupCity: "Shanghai",
      destinationCountry: "France",
      destinationCountryCode: "FR",
      destinationCity: "Paris",
      requestedWeightKg: "5.00",
      routeReviewRequired: false,
    };

    const reverseTrip = {
      departureCountry: "France",
      departureCountryCode: "FR",
      departureCity: "Paris",
      arrivalCountry: "China",
      arrivalCountryCode: "CN",
      arrivalCity: "Shanghai",
      receivingCutoffDate: "2027-03-01",
      remainingCapacityKg: "20.00",
      status: "Submitted" as const,
      routeReviewRequired: false,
    };

    const res = evaluateTripCompatibility(req, reverseTrip, "2026-12-03");
    expect(res.compatible).toBe(false);
    expect(res.blockers).toContain("Different country direction");
  });

  it("blocks opposite-direction assignment inside assignRequestToTrip even when called directly", async () => {
    const reverseTripRow = {
      id: "11111111-1111-4111-8111-111111111111",
      referenceCode: "EWT-0001",
      departureCountry: "France",
      departureCountryCode: "FR",
      arrivalCountry: "China",
      arrivalCountryCode: "CN",
      receivingCutoffDate: "2027-03-01",
      remainingCapacityKg: "20.00",
      totalCapacityKg: "20.00",
      status: "Submitted",
      routeReviewRequired: false,
    };

    const cnToFrRequestRow = {
      id: "22222222-2222-4222-8222-222222222222",
      referenceCode: "RD-0001",
      pickupCountry: "China",
      pickupCountryCode: "CN",
      destinationCountry: "France",
      destinationCountryCode: "FR",
      requestedWeightKg: "5.00",
      status: "Submitted",
      routeReviewRequired: false,
    };

    let selectCall = 0;
    const mockTx = {
      execute: vi.fn(async () => ({ rows: [{ id: "locked" }] })),
      select: vi.fn(() => ({
        from: () => ({
          where: () => ({
            limit: async () => {
              selectCall += 1;
              if (selectCall === 1) return [reverseTripRow];
              if (selectCall === 2) return [cnToFrRequestRow];
              return [];
            },
          }),
        }),
      })),
    };

    const mockDb = {
      transaction: async (fn: (tx: typeof mockTx) => Promise<unknown>) =>
        fn(mockTx),
    } as unknown as Parameters<typeof assignRequestToTrip>[0];

    await expect(
      assignRequestToTrip(mockDb, {
        requestId: cnToFrRequestRow.id,
        tripId: reverseTripRow.id,
        agreedWeightKg: "5",
        agreedPricePerKgRmb: "80",
        todayDate: "2026-12-03",
      })
    ).rejects.toMatchObject({
      name: "DomainError",
      statusCode: 409,
      code: "ROUTE_DIRECTION_MISMATCH",
    } satisfies Partial<DomainError>);
  });
});

describe("Admin-only authorization on countries endpoints", () => {
  it("rejects non-admin callers on GET/POST /api/admin/countries and PATCH /api/admin/countries/[code]", async () => {
    vi.resetModules();
    vi.doMock("@/lib/auth/session", () => ({
      requireApiRole: vi.fn(async (roles: string[]) => {
        expect(roles).toEqual(["admin"]);
        return {
          ok: false,
          response: new Response(
            JSON.stringify({ error: "You do not have permission for this resource." }),
            { status: 403 }
          ),
        };
      }),
    }));

    const { GET, POST } = await import("@/app/api/admin/countries/route");
    const { PATCH } = await import("@/app/api/admin/countries/[code]/route");

    const getRes = await GET();
    expect(getRes.status).toBe(403);

    const postRes = await POST(
      new Request("http://localhost/api/admin/countries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "FR" }),
      })
    );
    expect(postRes.status).toBe(403);

    const patchRes = await PATCH(
      new Request("http://localhost/api/admin/countries/FR", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: false }),
      }),
      { params: Promise.resolve({ code: "FR" }) }
    );
    expect(patchRes.status).toBe(403);

    vi.doUnmock("@/lib/auth/session");
  });
});
