import { asc, desc, eq, inArray } from "drizzle-orm";
import type { Database } from "@/db";
import {
  currencyExchangeRequests,
  profiles,
  requests,
  shipments,
  trips,
  type ApplicationStatus,
  type CurrencyExchangeRequest,
  type CurrencyExchangeStatus,
  type DeliveryRequest,
  type Profile,
  type Shipment,
  type ShipmentStage,
  type Trip,
} from "@/db/schema";

import { buildAdminHref } from "@/lib/config/admin-href";

export const ACTIVE_SHIPMENT_STAGES: readonly ShipmentStage[] = [
  "assigned",
  "picked_up",
  "delivered",
];

export type WorkQueueCategory =
  | "all"
  | "exchange"
  | "deliveries"
  | "trips"
  | "shipments";

export type WorkQueueItem =
  | {
      kind: "exchange";
      id: string;
      referenceCode: string;
      href: string;
      createdAt: Date;
      exchange: CurrencyExchangeRequest;
    }
  | {
      kind: "deliveries";
      id: string;
      referenceCode: string;
      href: string;
      createdAt: Date;
      request: DeliveryRequest;
      customer: Pick<
        Profile,
        "id" | "fullName" | "username" | "email" | "phoneE164" | "whatsappE164" | "wechatId"
      >;
    }
  | {
      kind: "trips";
      id: string;
      referenceCode: string;
      href: string;
      createdAt: Date;
      trip: Trip;
      traveler: Pick<
        Profile,
        "id" | "fullName" | "username" | "email" | "phoneE164" | "whatsappE164" | "wechatId"
      >;
    }
  | {
      kind: "shipments";
      id: string;
      referenceCode: string;
      href: string;
      createdAt: Date;
      shipment: Shipment;
    };

export interface AdminQueueSummaryCounts {
  newExchanges: number;
  unmatchedRequests: number;
  tripsToReview: number;
  awaitingPickup: number;
}

export function isActiveShipmentStage(stage: ShipmentStage): boolean {
  return (
    stage === "assigned" || stage === "picked_up" || stage === "delivered"
  );
}

/**
 * A delivery request is eligible for matching (and counted in "Unmatched requests")
 * when it has NO active/delivered shipment and its application status is not closed
 * ("Ended" or "Failed"). Canceling a pre-pickup shipment sets that shipment stage to
 * "canceled", so hasActiveShipment becomes false and the request automatically
 * re-enters the unmatched queue.
 */
export function isRequestEligibleForMatching(
  requestStatus: ApplicationStatus,
  hasActiveShipment: boolean
): boolean {
  if (hasActiveShipment) return false;
  return requestStatus !== "Ended" && requestStatus !== "Failed";
}

export function getRequestNextAction(params: {
  requestId: string;
  requestStatus: ApplicationStatus;
  activeShipment: Pick<Shipment, "id" | "referenceCode" | "stage"> | null;
  adminBasePath: string;
  returnTo?: string;
}): {
  kind: "open_shipment" | "open_match" | "open_request";
  label: string;
  href: string;
} {
  if (params.activeShipment) {
    return {
      kind: "open_shipment",
      label: "Open shipment",
      href: buildAdminHref(
        params.adminBasePath,
        `/shipments/${params.activeShipment.id}`
      ),
    };
  }
  const detailBase = buildAdminHref(
    params.adminBasePath,
    `/requests/${params.requestId}`
  );
  const detailHref = params.returnTo
    ? `${detailBase}?returnTo=${encodeURIComponent(params.returnTo)}`
    : detailBase;

  if (isRequestEligibleForMatching(params.requestStatus, false)) {
    return {
      kind: "open_match",
      label: "Open & match",
      href: detailHref,
    };
  }

  return {
    kind: "open_request",
    label: "Open request",
    href: detailHref,
  };
}

export function isTripInReviewQueue(status: ApplicationStatus): boolean {
  return status === "Submitted";
}

export function isExchangeInQueue(status: CurrencyExchangeStatus): boolean {
  return status === "New";
}

export function isShipmentAwaitingPickup(stage: ShipmentStage): boolean {
  return stage === "assigned";
}

/**
 * Pure builder deriving overview summary counts and work queue rows from the exact
 * same eligibility rules so summary counts and table rows always agree.
 */
export function buildAdminWorkQueue(input: {
  adminBasePath: string;
  exchanges: CurrencyExchangeRequest[];
  requestsWithCustomer: Array<{
    request: DeliveryRequest;
    customer: Pick<
      Profile,
      "id" | "fullName" | "username" | "email" | "phoneE164" | "whatsappE164" | "wechatId"
    >;
  }>;
  tripsWithTraveler: Array<{
    trip: Trip;
    traveler: Pick<
      Profile,
      "id" | "fullName" | "username" | "email" | "phoneE164" | "whatsappE164" | "wechatId"
    >;
  }>;
  shipments: Shipment[];
}): {
  counts: AdminQueueSummaryCounts;
  items: WorkQueueItem[];
} {
  const activeShipmentRequestIds = new Set<string>();
  for (const s of input.shipments) {
    if (s.requestId && isActiveShipmentStage(s.stage)) {
      activeShipmentRequestIds.add(s.requestId);
    }
  }

  // Uncontacted exchange guests first, oldest first to meet the 5-10 min SLA.
  const exchangeItems: WorkQueueItem[] = input.exchanges
    .filter((ex) => isExchangeInQueue(ex.status))
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
    .map((ex) => ({
      kind: "exchange",
      id: ex.id,
      referenceCode: ex.referenceCode,
      href: buildAdminHref(input.adminBasePath, `/currency-exchange/${ex.id}`),
      createdAt: new Date(ex.createdAt),
      exchange: ex,
    }));

  const requestItems: WorkQueueItem[] = input.requestsWithCustomer
    .filter(({ request }) =>
      isRequestEligibleForMatching(
        request.status,
        activeShipmentRequestIds.has(request.id)
      )
    )
    .sort(
      (a, b) =>
        new Date(a.request.createdAt).getTime() -
        new Date(b.request.createdAt).getTime()
    )
    .map(({ request, customer }) => ({
      kind: "deliveries",
      id: request.id,
      referenceCode: request.referenceCode,
      href: buildAdminHref(input.adminBasePath, `/requests/${request.id}`),
      createdAt: new Date(request.createdAt),
      request,
      customer,
    }));

  const tripItems: WorkQueueItem[] = input.tripsWithTraveler
    .filter(({ trip }) => isTripInReviewQueue(trip.status))
    .sort(
      (a, b) =>
        new Date(a.trip.createdAt).getTime() -
        new Date(b.trip.createdAt).getTime()
    )
    .map(({ trip, traveler }) => ({
      kind: "trips",
      id: trip.id,
      referenceCode: trip.referenceCode,
      href: buildAdminHref(input.adminBasePath, `/trips/${trip.id}`),
      createdAt: new Date(trip.createdAt),
      trip,
      traveler,
    }));

  const shipmentItems: WorkQueueItem[] = input.shipments
    .filter((s) => isShipmentAwaitingPickup(s.stage))
    .sort(
      (a, b) =>
        new Date(a.assignedAt).getTime() - new Date(b.assignedAt).getTime()
    )
    .map((s) => ({
      kind: "shipments",
      id: s.id,
      referenceCode: s.referenceCode,
      href: buildAdminHref(input.adminBasePath, `/shipments/${s.id}`),
      createdAt: new Date(s.assignedAt),
      shipment: s,
    }));

  return {
    counts: {
      newExchanges: exchangeItems.length,
      unmatchedRequests: requestItems.length,
      tripsToReview: tripItems.length,
      awaitingPickup: shipmentItems.length,
    },
    items: [...exchangeItems, ...requestItems, ...tripItems, ...shipmentItems],
  };
}

export async function getAdminOverviewQueueData(
  database: Database,
  adminBasePath: string
) {
  const [
    exchangesRows,
    requestsRows,
    tripsRows,
    activeOrAssignedShipments,
    manualShipments,
  ] = await Promise.all([
    database
      .select()
      .from(currencyExchangeRequests)
      .where(eq(currencyExchangeRequests.status, "New"))
      .orderBy(asc(currencyExchangeRequests.createdAt)),
    database
      .select({ request: requests, customer: profiles })
      .from(requests)
      .innerJoin(profiles, eq(requests.customerProfileId, profiles.id))
      .where(inArray(requests.status, ["Submitted", "In Process"]))
      .orderBy(asc(requests.createdAt)),
    database
      .select({ trip: trips, traveler: profiles })
      .from(trips)
      .innerJoin(profiles, eq(trips.travelerProfileId, profiles.id))
      .where(eq(trips.status, "Submitted"))
      .orderBy(asc(trips.createdAt)),
    database
      .select()
      .from(shipments)
      .where(inArray(shipments.stage, ["assigned", "picked_up", "delivered"]))
      .orderBy(asc(shipments.assignedAt)),
    database
      .select()
      .from(shipments)
      .where(eq(shipments.needsManualResolution, true))
      .orderBy(desc(shipments.assignedAt))
      .limit(10),
  ]);

  const queue = buildAdminWorkQueue({
    adminBasePath,
    exchanges: exchangesRows,
    requestsWithCustomer: requestsRows,
    tripsWithTraveler: tripsRows,
    shipments: activeOrAssignedShipments,
  });

  return {
    ...queue,
    manualShipments,
  };
}

export type ParsedReferenceTarget =
  | { kind: "request"; normalized: string }
  | { kind: "trip"; normalized: string }
  | { kind: "shipment"; normalized: string }
  | { kind: "exchange"; normalized: string };

export function parseAdminReference(rawInput: string): ParsedReferenceTarget | null {
  const trimmed = rawInput.trim().toUpperCase();
  if (!trimmed) return null;

  const match = /^(RD|EWT|SHP|FX)[-\s]?(\d{1,8})$/.exec(trimmed);
  if (!match) return null;

  const prefix = match[1];
  const numStr = match[2];
  const padded = numStr.length < 4 ? numStr.padStart(4, "0") : numStr;
  const normalized = `${prefix}-${padded}`;

  if (prefix === "RD") return { kind: "request", normalized };
  if (prefix === "EWT") return { kind: "trip", normalized };
  if (prefix === "SHP") return { kind: "shipment", normalized };
  return { kind: "exchange", normalized };
}
