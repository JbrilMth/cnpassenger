import { describe, expect, it } from "vitest";
import {
  buildE164,
  buildWhatsAppLink,
  formatDecimalDisplay,
  formatReference,
  formatRmb,
  hundredthsToDbString,
  multiplyWeightAndRateHundredths,
  parseDecimalToHundredths,
} from "@/lib/domain/format";
import {
  calculateAssignmentPreview,
  evaluateTripCompatibility,
} from "@/lib/domain/shipments";
import {
  profileFormSchema,
  requestCreateSchema,
  tripCreateSchema,
} from "@/lib/validation/schemas";

describe("Decimal kg & RMB accounting", () => {
  it("handles the exact required example without floating-point drift", () => {
    const step1 = calculateAssignmentPreview({
      tripRemainingKg: "20.00",
      agreedWeightKg: "6",
      agreedPricePerKgRmb: "80",
    });
    expect(step1.baseDeliveryPriceRmb).toBe("480.00");
    expect(step1.remainingAfterKg).toBe("14.00");
    expect(step1.hasSufficientCapacity).toBe(true);

    const step2 = calculateAssignmentPreview({
      tripRemainingKg: step1.remainingAfterKg,
      agreedWeightKg: "4",
      agreedPricePerKgRmb: "80",
    });
    expect(step2.baseDeliveryPriceRmb).toBe("320.00");
    expect(step2.remainingAfterKg).toBe("10.00");
    expect(step2.hasSufficientCapacity).toBe(true);
  });

  it("handles decimal weights and rates accurately", () => {
    const w = parseDecimalToHundredths("2.75");
    const r = parseDecimalToHundredths("85.5");
    const total = multiplyWeightAndRateHundredths(w, r);
    expect(hundredthsToDbString(total)).toBe("235.13");
    expect(formatDecimalDisplay("14.50")).toBe("14.5");
    expect(formatRmb("480.00")).toBe("480 RMB");
  });

  it("flags insufficient capacity", () => {
    const preview = calculateAssignmentPreview({
      tripRemainingKg: "5.50",
      agreedWeightKg: "6.00",
      agreedPricePerKgRmb: "80",
    });
    expect(preview.hasSufficientCapacity).toBe(false);
    expect(preview.remainingAfterKg).toBe("-0.50");
  });
});

describe("References, phones, and WhatsApp links", () => {
  it("formats references consistently", () => {
    expect(formatReference("EWT", 1)).toBe("EWT-0001");
    expect(formatReference("RD", 42)).toBe("RD-0042");
    expect(formatReference("SHP", 1005)).toBe("SHP-1005");
  });

  it("normalizes calling codes and builds wa.me links", () => {
    const e164 = buildE164("86", "0138 0013-8000");
    expect(e164).toBe("+8613800138000");
    expect(buildWhatsAppLink(e164)).toBe("https://wa.me/8613800138000");
    expect(buildWhatsAppLink("123")).toBeNull();
  });
});

describe("Trip compatibility matching", () => {
  const baseRequest = {
    pickupCountry: "China",
    pickupCountryCode: "CN",
    pickupCity: "Guangzhou",
    destinationCountry: "Morocco",
    destinationCountryCode: "MA",
    destinationCity: "Casablanca",
    requestedWeightKg: "6.00",
    routeReviewRequired: false,
  };

  const baseTrip = {
    departureCountry: "China",
    departureCountryCode: "CN",
    departureCity: "Guangzhou",
    arrivalCountry: "Morocco",
    arrivalCountryCode: "MA",
    arrivalCity: "Casablanca",
    receivingCutoffDate: "2026-12-20",
    remainingCapacityKg: "20.00",
    status: "Submitted" as const,
    routeReviewRequired: false,
  };

  it("matches compatible route, active status, open cutoff, and capacity", () => {
    const res = evaluateTripCompatibility(baseRequest, baseTrip, "2026-12-03");
    expect(res.compatible).toBe(true);
    expect(res.blockers).toHaveLength(0);
    expect(res.score).toBeGreaterThan(80);
  });

  it("rejects reverse direction, expired cutoff, closed status, and low capacity", () => {
    const expired = evaluateTripCompatibility(
      baseRequest,
      { ...baseTrip, receivingCutoffDate: "2026-12-01" },
      "2026-12-03"
    );
    expect(expired.compatible).toBe(false);
    expect(expired.blockers.some((b) => b.includes("cutoff"))).toBe(true);

    const closed = evaluateTripCompatibility(
      baseRequest,
      { ...baseTrip, status: "Ended" },
      "2026-12-03"
    );
    expect(closed.compatible).toBe(false);

    const lowCap = evaluateTripCompatibility(
      baseRequest,
      { ...baseTrip, remainingCapacityKg: "5.00" },
      "2026-12-03"
    );
    expect(lowCap.compatible).toBe(false);

    const reverse = evaluateTripCompatibility(
      baseRequest,
      {
        ...baseTrip,
        departureCountry: "Morocco",
        departureCountryCode: "MA",
        departureCity: "Casablanca",
        arrivalCountry: "China",
        arrivalCountryCode: "CN",
        arrivalCity: "Guangzhou",
      },
      "2026-12-03"
    );
    expect(reverse.compatible).toBe(false);
  });
});

describe("Validation schemas", () => {
  it("enforces receiving cutoff <= departure date on traveler trips", () => {
    const bad = tripCreateSchema.safeParse({
      departureCountry: "China",
      departureCity: "Shanghai",
      receivingAddress: "123 Nanjing Road, Shanghai",
      departureDate: "2026-12-10",
      departureFlightNumber: "MU553",
      receivingCutoffDate: "2026-12-12",
      arrivalCountry: "France",
      arrivalCity: "Paris",
      arrivalDate: "2026-12-11",
      arrivalFlightNumber: "MU553",
      totalCapacityKg: "15.5",
      pricePerKgRmb: "95",
      requirements: "No liquids",
    });
    expect(bad.success).toBe(false);

    const good = tripCreateSchema.safeParse({
      departureCountry: "China",
      departureCity: "Shanghai",
      receivingAddress: "123 Nanjing Road, Shanghai",
      departureDate: "2026-12-10",
      departureFlightNumber: "MU553",
      receivingCutoffDate: "2026-12-09",
      arrivalCountry: "France",
      arrivalCity: "Paris",
      arrivalDate: "2026-12-11",
      arrivalFlightNumber: "MU553",
      totalCapacityKg: "15.5",
      pricePerKgRmb: "95",
      requirements: "No liquids",
    });
    expect(good.success).toBe(true);
  });

  it("allows WhatsApp same as phone number or separate calling code", () => {
    const same = profileFormSchema.safeParse({
      role: "traveler",
      username: "li.wei_88",
      fullName: "Li Wei",
      phoneCode: "+86",
      phoneNumber: "13800138000",
      whatsappSameAsPhone: true,
      wechatId: "liwei_cn",
    });
    expect(same.success).toBe(true);

    const separateInvalid = profileFormSchema.safeParse({
      role: "customer",
      username: "sara.casa",
      fullName: "Sara Bennani",
      phoneCode: "+212",
      phoneNumber: "661123456",
      whatsappSameAsPhone: false,
      whatsappCode: "",
      whatsappNumber: "",
      wechatId: "sara_wx",
    });
    expect(separateInvalid.success).toBe(false);
  });

  it("validates positive decimal request weights", () => {
    expect(
      requestCreateSchema.safeParse({
        pickupCountry: "China",
        pickupCity: "Yiwu",
        pickupAddress: "Futian Market Block 2",
        destinationCountry: "United Arab Emirates",
        destinationCity: "Dubai",
        destinationAddress: "Al Rigga Street 14",
        goodsDescription: "Textile samples",
        requestedWeightKg: "4.25",
      }).success
    ).toBe(true);
  });
});
