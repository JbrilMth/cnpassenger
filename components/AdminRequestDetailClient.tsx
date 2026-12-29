"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useAdminHref } from "@/components/AdminBasePathContext";
import { AdminContactMenu } from "@/components/AdminContactMenu";
import {
  computeArrivalOnDepartureChange,
  getArrivalCountryOptions,
  HOME_COUNTRY,
  RouteEndpointFields,
  type RouteCountryOption,
} from "@/components/RouteCountryFields";
import {
  CompatibleBadge,
  ShipmentStageBadge,
  StatusBadge,
} from "@/components/StatusBadge";
import type {
  ApplicationStatus,
  DeliveryRequest,
  Profile,
  Shipment,
  Trip,
} from "@/db/schema";
import { APPLICATION_STATUSES } from "@/lib/constants/locations";
import {
  createIdempotencyKey,
  formatDecimalDisplay,
  formatRmb,
  hundredthsToDbString,
  multiplyWeightAndRateHundredths,
  parseDecimalToHundredths,
} from "@/lib/domain/format";
import type { TripCompatibilityResult } from "@/lib/domain/shipments";

interface CompatibleTripItem {
  trip: Trip;
  traveler: Profile;
  compatibility: TripCompatibilityResult;
}

interface DeleteImpact {
  canDelete: boolean;
  blockReason: string | null;
  assignedCount: number;
  pickedUpCount: number;
  deliveredCount: number;
  canceledCount: number;
  affectedShipmentRefs: string[];
}

interface AdminRequestDetailClientProps {
  initialRequest: DeliveryRequest;
  customer: Profile;
  initialShipments: Shipment[];
  initialCompatibleTrips: CompatibleTripItem[];
  initialDeleteImpact: DeleteImpact;
  homeCountry?: RouteCountryOption;
  partnerCountries?: RouteCountryOption[];
  returnTo: string;
  adminBasePath?: string;
}

export function AdminRequestDetailClient({
  initialRequest,
  customer,
  initialShipments,
  initialCompatibleTrips,
  initialDeleteImpact,
  homeCountry = HOME_COUNTRY,
  partnerCountries = [],
  returnTo,
  adminBasePath,
}: AdminRequestDetailClientProps) {
  const router = useRouter();
  const adminHref = useAdminHref(adminBasePath);

  const [reqData, setReqData] = useState(initialRequest);
  const [shipmentsList, setShipmentsList] = useState(initialShipments);
  const [tripsList, setTripsList] = useState(initialCompatibleTrips);
  const [deleteImpact, setDeleteImpact] = useState(initialDeleteImpact);

  const [status, setStatus] = useState<ApplicationStatus>(initialRequest.status);
  const [adminNotes, setAdminNotes] = useState(initialRequest.adminNotes);
  const [savingStatusNotes, setSavingStatusNotes] = useState(false);

  // Edit request fields state
  const [editing, setEditing] = useState(false);
  const [pickupCountry, setPickupCountry] = useState(
    initialRequest.pickupCountryCode ?? ""
  );
  const [pickupCity, setPickupCity] = useState(initialRequest.pickupCity);
  const [pickupAddress, setPickupAddress] = useState(
    initialRequest.pickupAddress
  );
  const [destinationCountry, setDestinationCountry] = useState(
    initialRequest.destinationCountryCode ?? ""
  );
  const [destinationCity, setDestinationCity] = useState(
    initialRequest.destinationCity
  );
  const [destinationAddress, setDestinationAddress] = useState(
    initialRequest.destinationAddress
  );
  const [goodsDescription, setGoodsDescription] = useState(
    initialRequest.goodsDescription
  );
  const [requestedWeightKg, setRequestedWeightKg] = useState(
    initialRequest.requestedWeightKg
  );

  // Trip selection & comparison on right side
  const compatibleTrips = useMemo(
    () => tripsList.filter((item) => item.compatibility.compatible),
    [tripsList]
  );
  const [showAllTrips, setShowAllTrips] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState<string>(() => {
    const firstCompat = initialCompatibleTrips.find(
      (item) => item.compatibility.compatible
    );
    return firstCompat?.trip.id ?? initialCompatibleTrips[0]?.trip.id ?? "";
  });

  // Agreed assignment preview & submit state
  const initialSelectedTrip =
    initialCompatibleTrips.find(
      (item) =>
        item.trip.id ===
        (initialCompatibleTrips.find((t) => t.compatibility.compatible)?.trip
          .id ??
          initialCompatibleTrips[0]?.trip.id)
    ) ?? null;

  const [agreedWeightKg, setAgreedWeightKg] = useState(
    formatDecimalDisplay(initialRequest.requestedWeightKg)
  );
  const [agreedRateRmb, setAgreedRateRmb] = useState(
    initialSelectedTrip
      ? formatDecimalDisplay(initialSelectedTrip.trip.pricePerKgRmb)
      : ""
  );
  const [assignKey, setAssignKey] = useState<string>(() =>
    createIdempotencyKey()
  );
  const [assigning, setAssigning] = useState(false);
  const [createdShipmentBanner, setCreatedShipmentBanner] = useState<{
    shipment: Shipment;
    tripRef: string;
    remainingAfterKg: string;
  } | null>(null);

  // Secondary feedback & busy states
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [shipmentBusyId, setShipmentBusyId] = useState<string | null>(null);
  const [confirmCancelShipmentId, setConfirmCancelShipmentId] = useState<
    string | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const activeShipment = shipmentsList.find(
    (s) =>
      s.stage === "assigned" ||
      s.stage === "picked_up" ||
      s.stage === "delivered"
  );
  const canceledHistory = shipmentsList.filter((s) => s.stage === "canceled");

  const selectableTrips = showAllTrips ? tripsList : compatibleTrips;
  const selectedTripItem =
    tripsList.find((item) => item.trip.id === selectedTripId) ??
    selectableTrips[0] ??
    null;

  function selectTrip(item: CompatibleTripItem) {
    setSelectedTripId(item.trip.id);
    setAgreedWeightKg(formatDecimalDisplay(reqData.requestedWeightKg));
    setAgreedRateRmb(formatDecimalDisplay(item.trip.pricePerKgRmb));
    setAssignKey(createIdempotencyKey());
  }

  async function refreshFromServer() {
    const res = await fetch(`/api/admin/requests/${reqData.id}`, {
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = await res.json();
    setReqData(data.request);
    setStatus(data.request.status);
    setAdminNotes(data.request.adminNotes);
    setPickupCountry(data.request.pickupCountryCode ?? "");
    setPickupCity(data.request.pickupCity);
    setPickupAddress(data.request.pickupAddress);
    setDestinationCountry(data.request.destinationCountryCode ?? "");
    setDestinationCity(data.request.destinationCity);
    setDestinationAddress(data.request.destinationAddress);
    setGoodsDescription(data.request.goodsDescription);
    setRequestedWeightKg(data.request.requestedWeightKg);
    setShipmentsList(data.shipments);
    const nextTrips = data.compatibleTrips as CompatibleTripItem[];
    setTripsList(nextTrips);
    const keepSelected = nextTrips.find((t) => t.trip.id === selectedTripId);
    if (!keepSelected) {
      const nextDefault =
        nextTrips.find((t) => t.compatibility.compatible) ?? nextTrips[0];
      setSelectedTripId(nextDefault?.trip.id ?? "");
      if (nextDefault) {
        setAgreedRateRmb(formatDecimalDisplay(nextDefault.trip.pricePerKgRmb));
      }
    }
    setDeleteImpact(data.deleteImpact);
    router.refresh();
  }

  async function handleSaveStatusAndNotes(e: React.FormEvent) {
    e.preventDefault();
    setSavingStatusNotes(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/requests/${reqData.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNotes }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Failed to update request.",
        });
        return;
      }
      setReqData(body.request);
      setBanner({ type: "success", text: "Status and private notes saved." });
      router.refresh();
    } catch {
      setBanner({ type: "error", text: "Network error while saving." });
    } finally {
      setSavingStatusNotes(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setSavingStatusNotes(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/requests/${reqData.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickupCountry,
          pickupCity,
          pickupAddress,
          destinationCountry,
          destinationCity,
          destinationAddress,
          goodsDescription,
          requestedWeightKg,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Could not update request fields.",
        });
        return;
      }
      setEditing(false);
      await refreshFromServer();
      setAgreedWeightKg(formatDecimalDisplay(body.request.requestedWeightKg));
      setBanner({ type: "success", text: "Request details updated." });
    } catch {
      setBanner({ type: "error", text: "Network error while updating." });
    } finally {
      setSavingStatusNotes(false);
    }
  }

  async function handleConfirmAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTripItem || activeShipment) return;

    setAssigning(true);
    setBanner(null);
    setCreatedShipmentBanner(null);

    try {
      const res = await fetch("/api/admin/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: reqData.id,
          tripId: selectedTripItem.trip.id,
          agreedWeightKg,
          agreedPricePerKgRmb: agreedRateRmb,
          idempotencyKey: assignKey,
        }),
      });
      const body = await res.json();

      if (!res.ok) {
        setBanner({
          type: "error",
          text:
            body?.error ||
            "Assignment conflict: trip capacity or status changed while the page was open. Review the updated availability and try again.",
        });
        setAssignKey(createIdempotencyKey());
        await refreshFromServer();
        return;
      }

      setCreatedShipmentBanner({
        shipment: body.shipment,
        tripRef: body.trip.referenceCode,
        remainingAfterKg: formatDecimalDisplay(body.trip.remainingCapacityKg),
      });
      await refreshFromServer();
    } catch {
      setBanner({
        type: "error",
        text: "Network error while confirming assignment.",
      });
    } finally {
      setAssigning(false);
    }
  }

  async function handleShipmentAction(
    shipmentId: string,
    action: "mark_picked_up" | "mark_delivered" | "cancel_before_pickup"
  ) {
    setShipmentBusyId(shipmentId);
    setBanner(null);
    setCreatedShipmentBanner(null);
    try {
      const res = await fetch(`/api/admin/shipments/${shipmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          cancelReason:
            action === "cancel_before_pickup"
              ? "Canceled before pickup by admin"
              : undefined,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Could not update shipment.",
        });
        await refreshFromServer();
        return;
      }

      setConfirmCancelShipmentId(null);
      await refreshFromServer();
      setBanner({
        type: "success",
        text:
          action === "cancel_before_pickup"
            ? "Shipment canceled before pickup, trip capacity restored, and request returned to matching."
            : action === "mark_picked_up"
              ? "Shipment marked as picked up."
              : "Shipment marked as delivered; trip capacity remains consumed.",
      });
    } catch {
      setBanner({
        type: "error",
        text: "Network error while updating shipment.",
      });
    } finally {
      setShipmentBusyId(null);
    }
  }

  async function handleDeleteRequest() {
    setDeleting(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/requests/${reqData.id}`, {
        method: "DELETE",
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Could not delete request.",
        });
        setDeleting(false);
        return;
      }
      router.push(returnTo);
      router.refresh();
    } catch {
      setBanner({
        type: "error",
        text: "Network error while deleting request.",
      });
      setDeleting(false);
    }
  }

  // Live assignment preview math for selected trip
  let previewSummary: {
    valid: boolean;
    totalRmb: string;
    remainingAfter: string;
    insufficient: boolean;
  } | null = null;
  if (selectedTripItem && !activeShipment) {
    try {
      const wH = parseDecimalToHundredths(agreedWeightKg);
      const rH = parseDecimalToHundredths(agreedRateRmb);
      const remH = parseDecimalToHundredths(
        selectedTripItem.trip.remainingCapacityKg
      );
      if (wH > 0 && rH > 0) {
        const totalH = multiplyWeightAndRateHundredths(wH, rH);
        const afterH = remH - wH;
        previewSummary = {
          valid: true,
          totalRmb: formatRmb(hundredthsToDbString(totalH)),
          remainingAfter: formatDecimalDisplay(hundredthsToDbString(afterH)),
          insufficient: afterH < 0,
        };
      }
    } catch {
      previewSummary = null;
    }
  }

  const sameDirectionOnSelectedTrip = selectedTripItem
    ? Boolean(
        selectedTripItem.trip.departureCountryCode &&
          reqData.pickupCountryCode &&
          selectedTripItem.trip.arrivalCountryCode &&
          reqData.destinationCountryCode
      ) &&
      selectedTripItem.trip.departureCountryCode === reqData.pickupCountryCode &&
      selectedTripItem.trip.arrivalCountryCode ===
        reqData.destinationCountryCode
    : false;

  const canConfirmSelectedTrip = Boolean(
    selectedTripItem &&
      !activeShipment &&
      !reqData.routeReviewRequired &&
      !selectedTripItem.trip.routeReviewRequired &&
      sameDirectionOnSelectedTrip &&
      reqData.status !== "Ended" &&
      reqData.status !== "Failed" &&
      selectedTripItem.trip.status !== "Ended" &&
      selectedTripItem.trip.status !== "Failed" &&
      selectedTripItem.compatibility.compatible &&
      previewSummary?.valid &&
      !previewSummary.insufficient
  );

  // Build concise explanation when 0 trips qualify
  const incompatibilityReasons = useMemo(() => {
    if (compatibleTrips.length > 0) return [];
    if (tripsList.length === 0) {
      return ["No traveler trips have been submitted yet."];
    }
    const reasons = new Set<string>();
    for (const t of tripsList) {
      for (const b of t.compatibility.blockers) {
        reasons.add(b);
      }
    }
    return Array.from(reasons).slice(0, 4);
  }, [compatibleTrips.length, tripsList]);

  return (
    <div className="space-y-6">
      {/* Breadcrumb + Request Header */}
      <div className="space-y-2">
        <nav aria-label="Breadcrumb" className="text-xs text-[#4B616E]">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link
                href={adminHref()}
                prefetch={false}
                className="hover:text-[#142D3B] hover:underline"
              >
                Overview
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={returnTo}
                className="hover:text-[#142D3B] hover:underline"
              >
                Delivery requests
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-mono font-semibold text-[#142D3B]">
              {reqData.referenceCode}
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="tabular-nums font-mono text-2xl font-semibold tracking-tight text-[#142D3B]">
                {reqData.referenceCode}
              </h1>
              <StatusBadge status={reqData.status} />
              {activeShipment ? (
                <ShipmentStageBadge stage={activeShipment.stage} />
              ) : (
                <span className="rounded-md border border-border bg-white px-2.5 py-0.5 text-xs font-medium text-[#4B616E]">
                  Unmatched
                </span>
              )}
            </div>
            <p className="mt-1 text-base font-medium text-[#142D3B]">
              {reqData.pickupCity}, {reqData.pickupCountry} →{" "}
              {reqData.destinationCity}, {reqData.destinationCountry}
            </p>
          </div>

          {activeShipment ? (
            <Link
              href={adminHref(`/shipments/${activeShipment.id}`)}
              prefetch={false}
              className="rounded-md bg-[#AC402A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#913421]"
            >
              Open shipment ({activeShipment.referenceCode})
            </Link>
          ) : null}
        </div>
      </div>

      {/* Banners */}
      {createdShipmentBanner ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#6EE7B7] bg-[#ECFDF5] px-4 py-3 text-sm text-[#065F46]"
        >
          <div>
            <strong className="font-mono">
              {createdShipmentBanner.shipment.referenceCode}
            </strong>{" "}
            created — assigned {reqData.referenceCode} to{" "}
            <strong className="font-mono">{createdShipmentBanner.tripRef}</strong>{" "}
            ({createdShipmentBanner.remainingAfterKg} kg left on trip).
          </div>
          <Link
            href={adminHref(`/shipments/${createdShipmentBanner.shipment.id}`)}
            prefetch={false}
            className="rounded-md bg-[#065F46] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#054c38]"
          >
            Open shipment
          </Link>
        </div>
      ) : null}

      {banner ? (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={`rounded-md border px-4 py-3 text-sm ${
            banner.type === "error"
              ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]"
              : "border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]"
          }`}
        >
          {banner.text}
        </div>
      ) : null}

      {reqData.routeReviewRequired ? (
        <div
          role="alert"
          className="rounded-md border border-[#F59E0B]/40 bg-[#FEF3C7] px-4 py-3 text-xs text-[#92400E]"
        >
          <strong>Route review required:</strong>{" "}
          {reqData.routeReviewReason ||
            "Historical route needs admin review before assignment."}{" "}
          Edit the request route below with enabled countries to clear this flag.
        </div>
      ) : null}

      {/* Main Side-by-Side Decision Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* LEFT PANEL: Customer Request */}
        <section className="rounded-lg border border-border bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#4B616E]">
                Customer request
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-[#142D3B]">
                  {customer.fullName}
                </h2>
                <span className="text-xs text-[#4B616E]">
                  @{customer.username}
                </span>
                <StatusBadge status={reqData.status} />
              </div>
            </div>

            <AdminContactMenu
              person={customer}
              buttonLabel="Contact customer"
              roleLabel="Customer"
              align="right"
              prefillMessage={`Hello ${customer.fullName}, regarding your CNPassengers request ${reqData.referenceCode}.`}
            />
          </div>

          {!editing ? (
            <div className="mt-4 space-y-4 text-sm">
              <dl className="grid grid-cols-2 gap-4 rounded-md border border-border bg-surface-subtle p-3.5">
                <div>
                  <dt className="text-xs text-[#4B616E]">Requested weight</dt>
                  <dd className="tabular-nums mt-0.5 text-lg font-semibold text-[#142D3B]">
                    {formatDecimalDisplay(reqData.requestedWeightKg)} kg
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4B616E]">Route</dt>
                  <dd className="mt-0.5 text-xs font-semibold text-[#142D3B]">
                    {reqData.pickupCity}, {reqData.pickupCountry} →{" "}
                    {reqData.destinationCity}, {reqData.destinationCountry}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="text-xs font-medium text-[#4B616E]">
                  Goods description
                </p>
                <p className="mt-1 whitespace-pre-line text-sm text-[#142D3B]">
                  {reqData.goodsDescription}
                </p>
              </div>

              {/* Expandable full addresses */}
              <details className="rounded-md border border-border bg-surface-subtle px-3.5 py-2.5 text-xs">
                <summary className="flex cursor-pointer items-center gap-1.5 font-medium text-[#142D3B]">
                  <ChevronRight className="h-3.5 w-3.5 text-[#4B616E]" aria-hidden="true" />
                  <span>Full pickup &amp; delivery addresses</span>
                </summary>
                <div className="mt-2.5 space-y-2 border-t border-border pt-2.5 text-[#4B616E]">
                  <div>
                    <p className="font-semibold text-[#142D3B]">
                      Pickup ({reqData.pickupCity}, {reqData.pickupCountry})
                    </p>
                    <p className="mt-0.5 whitespace-pre-line">
                      {reqData.pickupAddress}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#142D3B]">
                      Delivery ({reqData.destinationCity},{" "}
                      {reqData.destinationCountry})
                    </p>
                    <p className="mt-0.5 whitespace-pre-line">
                      {reqData.destinationAddress}
                    </p>
                  </div>
                </div>
              </details>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="rounded-md border border-border-strong bg-white px-3 py-1.5 text-xs font-medium text-[#142D3B] hover:bg-surface-subtle"
                >
                  Edit details
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
              <RouteEndpointFields
                countryLabel="Pickup country"
                cityLabel="Pickup city"
                countryValue={pickupCountry}
                cityValue={pickupCity}
                onCountryChange={(code) => {
                  setPickupCountry(code);
                  setDestinationCountry((prev) =>
                    computeArrivalOnDepartureChange(
                      code,
                      prev,
                      partnerCountries
                    )
                  );
                }}
                onCityChange={setPickupCity}
                options={
                  partnerCountries.length === 0
                    ? []
                    : [homeCountry, ...partnerCountries]
                }
                disabledCountry={partnerCountries.length === 0}
                emptyOptionLabel={
                  partnerCountries.length === 0
                    ? "No international routes are available yet"
                    : "Select pickup country…"
                }
              />
              <div>
                <label className="block text-xs font-medium text-[#142D3B]">
                  Pickup address
                </label>
                <textarea
                  rows={2}
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  required
                  className="mt-1 block w-full rounded-md border border-border-strong px-2.5 py-1.5 text-sm"
                />
              </div>
              <RouteEndpointFields
                countryLabel="Destination country"
                cityLabel="Destination city"
                countryValue={destinationCountry}
                cityValue={destinationCity}
                onCountryChange={setDestinationCountry}
                onCityChange={setDestinationCity}
                options={getArrivalCountryOptions(
                  pickupCountry,
                  homeCountry,
                  partnerCountries
                )}
                disabledCountry={
                  partnerCountries.length === 0 ||
                  (pickupCountry !== "" && pickupCountry !== homeCountry.code)
                }
                emptyOptionLabel={
                  pickupCountry === homeCountry.code
                    ? "Select enabled partner country…"
                    : "Select pickup country first"
                }
              />
              <div>
                <label className="block text-xs font-medium text-[#142D3B]">
                  Delivery address
                </label>
                <textarea
                  rows={2}
                  value={destinationAddress}
                  onChange={(e) => setDestinationAddress(e.target.value)}
                  required
                  className="mt-1 block w-full rounded-md border border-border-strong px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#142D3B]">
                  Goods description
                </label>
                <textarea
                  rows={2}
                  value={goodsDescription}
                  onChange={(e) => setGoodsDescription(e.target.value)}
                  required
                  className="mt-1 block w-full rounded-md border border-border-strong px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#142D3B]">
                  Requested weight (kg)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.1"
                  value={requestedWeightKg}
                  onChange={(e) => setRequestedWeightKg(e.target.value)}
                  required
                  className="tabular-nums mt-1 block w-36 rounded-md border border-border-strong px-2.5 py-1.5 text-sm"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={savingStatusNotes}
                  className="rounded-md bg-[#142D3B] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-[#4B616E]"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Application status & private admin notes */}
          <form
            onSubmit={handleSaveStatusAndNotes}
            className="mt-5 space-y-3 border-t border-border pt-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="req-status-select"
                  className="block text-xs font-semibold text-[#142D3B]"
                >
                  Application status
                </label>
                <select
                  id="req-status-select"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as ApplicationStatus)
                  }
                  className="mt-1 block w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm text-[#142D3B]"
                >
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={savingStatusNotes}
                  className="w-full rounded-md bg-[#142D3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0e202a] disabled:opacity-60"
                >
                  {savingStatusNotes ? "Saving…" : "Save status & notes"}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="req-admin-notes"
                className="block text-xs font-semibold text-[#142D3B]"
              >
                Private admin notes
              </label>
              <textarea
                id="req-admin-notes"
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Call notes, pickup schedule, agreed conditions (visible only to admins)…"
                className="mt-1 block w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm text-[#142D3B]"
              />
            </div>
          </form>
        </section>

        {/* RIGHT PANEL: Active Shipment OR Selected Compatible Trip */}
        <section className="rounded-lg border border-border bg-white p-5">
          {activeShipment ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#4B616E]">
                    Active shipment
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Link
                      href={adminHref(`/shipments/${activeShipment.id}`)}
                      prefetch={false}
                      className="tabular-nums font-mono text-lg font-semibold text-[#AC402A] underline"
                    >
                      {activeShipment.referenceCode}
                    </Link>
                    <ShipmentStageBadge stage={activeShipment.stage} />
                  </div>
                </div>
                <Link
                  href={adminHref(`/shipments/${activeShipment.id}`)}
                  prefetch={false}
                  className="rounded-md bg-[#AC402A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#913421]"
                >
                  Open shipment
                </Link>
              </div>

              <dl className="grid grid-cols-2 gap-4 rounded-md border border-border bg-surface-subtle p-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-[#4B616E]">Agreed weight</dt>
                  <dd className="tabular-nums mt-0.5 font-semibold text-[#142D3B]">
                    {formatDecimalDisplay(activeShipment.agreedWeightKg)} kg
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4B616E]">Agreed rate</dt>
                  <dd className="tabular-nums mt-0.5 font-semibold text-[#142D3B]">
                    {formatRmb(activeShipment.agreedPricePerKgRmb)}/kg
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4B616E]">Base price</dt>
                  <dd className="tabular-nums mt-0.5 font-semibold text-[#142D3B]">
                    {formatRmb(activeShipment.baseDeliveryPriceRmb)}
                  </dd>
                </div>
              </dl>

              <div className="text-xs text-[#4B616E]">
                Assigned trip:{" "}
                {activeShipment.tripId ? (
                  <Link
                    href={adminHref(`/trips/${activeShipment.tripId}`)}
                    prefetch={false}
                    className="font-mono font-semibold text-[#AC402A] underline"
                  >
                    {activeShipment.tripRefSnapshot}
                  </Link>
                ) : (
                  <span className="font-mono">
                    {activeShipment.tripRefSnapshot}
                  </span>
                )}{" "}
                ({activeShipment.travelerNameSnapshot})
              </div>

              {activeShipment.needsManualResolution ? (
                <p className="rounded border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  Flagged for manual resolution (post-pickup trip failure).
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                {activeShipment.stage === "assigned" ? (
                  <>
                    <button
                      type="button"
                      disabled={shipmentBusyId === activeShipment.id}
                      onClick={() =>
                        handleShipmentAction(
                          activeShipment.id,
                          "mark_picked_up"
                        )
                      }
                      className="rounded-md bg-[#142D3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0e202a] disabled:opacity-60"
                    >
                      Mark picked up
                    </button>

                    {confirmCancelShipmentId === activeShipment.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={shipmentBusyId === activeShipment.id}
                          onClick={() =>
                            handleShipmentAction(
                              activeShipment.id,
                              "cancel_before_pickup"
                            )
                          }
                          className="cursor-pointer rounded-md bg-danger-text px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7F1616]"
                        >
                          Confirm cancel {activeShipment.referenceCode}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelShipmentId(null)}
                          className="rounded-md border border-border-strong px-2.5 py-1.5 text-xs font-medium text-[#4B616E]"
                        >
                          Keep
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmCancelShipmentId(activeShipment.id)
                        }
                        className="rounded-md border border-[#FCA5A5] bg-white px-3.5 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                      >
                        Cancel before pickup
                      </button>
                    )}
                  </>
                ) : null}

                {activeShipment.stage === "picked_up" ? (
                  <button
                    type="button"
                    disabled={shipmentBusyId === activeShipment.id}
                    onClick={() =>
                      handleShipmentAction(activeShipment.id, "mark_delivered")
                    }
                    className="rounded-md bg-[#065F46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#054c38] disabled:opacity-60"
                  >
                    Mark delivered
                  </button>
                ) : null}
              </div>

              {canceledHistory.length > 0 ? (
                <div className="border-t border-border pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#4B616E]">
                    Prior canceled assignments ({canceledHistory.length})
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#4B616E]">
                    {canceledHistory.map((c) => (
                      <li key={c.id} className="tabular-nums">
                        <Link
                          href={adminHref(`/shipments/${c.id}`)}
                          prefetch={false}
                          className="font-mono font-semibold text-[#142D3B] underline"
                        >
                          {c.referenceCode}
                        </Link>{" "}
                        on {c.tripRefSnapshot} ·{" "}
                        {formatDecimalDisplay(c.agreedWeightKg)} kg ·{" "}
                        {c.cancelReason || "Canceled"}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#4B616E]">
                    Selected traveler trip
                  </p>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    {compatibleTrips.length > 0
                      ? `${compatibleTrips.length} compatible trip(s) qualify`
                      : "No qualifying compatible trips"}
                  </p>
                </div>

                {tripsList.length > 0 &&
                tripsList.length > compatibleTrips.length ? (
                  <button
                    type="button"
                    onClick={() => setShowAllTrips((prev) => !prev)}
                    className="rounded-md border border-border-strong bg-white px-3 py-1.5 text-xs font-medium text-[#142D3B] hover:bg-surface-subtle"
                  >
                    {showAllTrips
                      ? `Compatible only (${compatibleTrips.length})`
                      : `Compare all trips (${tripsList.length})`}
                  </button>
                ) : null}
              </div>

              {/* Switcher strip when multiple trips can be compared */}
              {selectableTrips.length > 1 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#4B616E]">
                    Compare and switch trips:
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {selectableTrips.map((item) => {
                      const active = selectedTripItem?.trip.id === item.trip.id;
                      return (
                        <button
                          key={item.trip.id}
                          type="button"
                          onClick={() => selectTrip(item)}
                          className={`rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                            active
                              ? "border-[#AC402A] bg-[#FDF2EF]"
                              : "border-border bg-surface-subtle hover:bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="tabular-nums font-mono font-semibold text-[#142D3B]">
                              {item.trip.referenceCode}
                            </span>
                            <CompatibleBadge
                              compatible={item.compatibility.compatible}
                            />
                          </div>
                          <p className="mt-1 truncate font-medium text-[#142D3B]">
                            {item.traveler.fullName}
                          </p>
                          <p className="tabular-nums text-[#4B616E]">
                            {formatDecimalDisplay(
                              item.trip.remainingCapacityKg
                            )}{" "}
                            kg left · {formatRmb(item.trip.pricePerKgRmb)}/kg
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Selected trip detail panel */}
              {selectedTripItem &&
              (selectedTripItem.compatibility.compatible || showAllTrips) ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={adminHref(`/trips/${selectedTripItem.trip.id}`)}
                          prefetch={false}
                          className="tabular-nums font-mono text-lg font-semibold text-[#AC402A] underline"
                        >
                          {selectedTripItem.trip.referenceCode}
                        </Link>
                        <CompatibleBadge
                          compatible={
                            selectedTripItem.compatibility.compatible
                          }
                        />
                        <StatusBadge status={selectedTripItem.trip.status} />
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#142D3B]">
                        {selectedTripItem.traveler.fullName}{" "}
                        <span className="text-xs font-normal text-[#4B616E]">
                          @{selectedTripItem.traveler.username}
                        </span>
                      </p>
                      <p className="text-xs text-[#4B616E]">
                        {selectedTripItem.trip.departureCity},{" "}
                        {selectedTripItem.trip.departureCountry} →{" "}
                        {selectedTripItem.trip.arrivalCity},{" "}
                        {selectedTripItem.trip.arrivalCountry}
                      </p>
                    </div>

                    <AdminContactMenu
                      person={selectedTripItem.traveler}
                      buttonLabel="Contact traveler"
                      roleLabel="Traveler"
                      align="right"
                      prefillMessage={`Hello ${selectedTripItem.traveler.fullName}, regarding your CNPassengers trip ${selectedTripItem.trip.referenceCode}.`}
                    />
                  </div>

                  <dl className="grid grid-cols-2 gap-3 rounded-md border border-border bg-surface-subtle p-3.5 text-xs sm:grid-cols-4">
                    <div>
                      <dt className="text-[#4B616E]">Available kg</dt>
                      <dd className="tabular-nums mt-0.5 text-sm font-semibold text-[#142D3B]">
                        {formatDecimalDisplay(
                          selectedTripItem.trip.remainingCapacityKg
                        )}{" "}
                        /{" "}
                        {formatDecimalDisplay(
                          selectedTripItem.trip.totalCapacityKg
                        )}{" "}
                        kg
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4B616E]">Rate</dt>
                      <dd className="tabular-nums mt-0.5 text-sm font-semibold text-[#142D3B]">
                        {formatRmb(selectedTripItem.trip.pricePerKgRmb)}/kg
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4B616E]">Receiving cutoff</dt>
                      <dd className="tabular-nums mt-0.5 text-sm font-semibold text-[#142D3B]">
                        {selectedTripItem.trip.receivingCutoffDate}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4B616E]">Departure date</dt>
                      <dd className="tabular-nums mt-0.5 text-sm font-semibold text-[#142D3B]">
                        {selectedTripItem.trip.departureDate}
                      </dd>
                    </div>
                  </dl>

                  <div>
                    <p className="text-xs font-medium text-[#4B616E]">
                      Traveler requirements
                    </p>
                    <p className="mt-1 text-sm text-[#142D3B]">
                      {selectedTripItem.trip.requirements || "None listed."}
                    </p>
                  </div>

                  {selectedTripItem.compatibility.blockers.length > 0 ? (
                    <div className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
                      <p className="font-semibold">Why this trip does not qualify:</p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4">
                        {selectedTripItem.compatibility.blockers.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-md border border-border bg-surface-subtle p-4 text-sm text-[#4B616E]">
                  <p className="font-semibold text-[#142D3B]">
                    No trips currently qualify for this delivery request.
                  </p>
                  {incompatibilityReasons.length > 0 ? (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs">
                      {incompatibilityReasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  ) : null}
                  {tripsList.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowAllTrips(true)}
                      className="mt-3 rounded-md border border-border-strong bg-white px-3 py-1.5 text-xs font-medium text-[#142D3B] hover:bg-canvas-ops"
                    >
                      Inspect all {tripsList.length} existing trip(s)
                    </button>
                  ) : null}
                </div>
              )}

              {canceledHistory.length > 0 ? (
                <div className="border-t border-border pt-3 text-xs text-[#4B616E]">
                  Prior canceled assignment:{" "}
                  {canceledHistory.map((c, idx) => (
                    <span key={c.id}>
                      {idx > 0 ? ", " : ""}
                      <Link
                        href={adminHref(`/shipments/${c.id}`)}
                        prefetch={false}
                        className="font-mono font-semibold text-[#142D3B] underline"
                      >
                        {c.referenceCode}
                      </Link>{" "}
                      ({c.tripRefSnapshot})
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          )}
        </section>
      </div>

      {/* ASSIGNMENT SUMMARY DIRECTLY BENEATH BOTH SIDES */}
      {!activeShipment &&
      selectedTripItem &&
      (selectedTripItem.compatibility.compatible || showAllTrips) ? (
        <section className="rounded-lg border border-border bg-white p-5">
          <form onSubmit={handleConfirmAssign} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <h2 className="text-base font-semibold text-[#142D3B]">
                  Assignment summary
                </h2>
                <p className="text-xs text-[#4B616E]">
                  Assigning{" "}
                  <span className="font-mono font-semibold text-[#142D3B]">
                    {reqData.referenceCode}
                  </span>{" "}
                  to{" "}
                  <span className="font-mono font-semibold text-[#142D3B]">
                    {selectedTripItem.trip.referenceCode}
                  </span>
                </p>
              </div>
              <CompatibleBadge
                compatible={selectedTripItem.compatibility.compatible}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
              <div className="md:col-span-3">
                <label
                  htmlFor="assign-weight"
                  className="block text-xs font-medium text-[#142D3B]"
                >
                  Agreed weight (kg)
                </label>
                <input
                  id="assign-weight"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={agreedWeightKg}
                  onChange={(e) => setAgreedWeightKg(e.target.value)}
                  required
                  className="tabular-nums mt-1 block w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm text-[#142D3B]"
                />
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="assign-rate"
                  className="block text-xs font-medium text-[#142D3B]"
                >
                  Agreed rate (RMB/kg)
                </label>
                <input
                  id="assign-rate"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={agreedRateRmb}
                  onChange={(e) => setAgreedRateRmb(e.target.value)}
                  required
                  className="tabular-nums mt-1 block w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm text-[#142D3B]"
                />
              </div>

              <div className="md:col-span-4">
                {previewSummary ? (
                  <div
                    className={`rounded-md border px-3.5 py-2 text-sm tabular-nums ${
                      previewSummary.insufficient
                        ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]"
                        : "border-border bg-surface-subtle text-[#142D3B]"
                    }`}
                  >
                    {previewSummary.insufficient ? (
                      <p className="text-xs font-medium">
                        Exceeds{" "}
                        {formatDecimalDisplay(
                          selectedTripItem.trip.remainingCapacityKg
                        )}{" "}
                        kg remaining on{" "}
                        {selectedTripItem.trip.referenceCode}.
                      </p>
                    ) : (
                      <>
                        <p className="font-semibold">
                          {formatDecimalDisplay(agreedWeightKg)} kg ×{" "}
                          {formatDecimalDisplay(agreedRateRmb)} RMB/kg ={" "}
                          {previewSummary.totalRmb}
                        </p>
                        <p className="text-xs text-[#4B616E]">
                          {previewSummary.remainingAfter} kg would remain.
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#6B7280]">
                    Enter valid positive weight and rate to preview total.
                  </p>
                )}
              </div>

              <div className="md:col-span-2 md:flex md:justify-end">
                <button
                  type="submit"
                  disabled={assigning || !canConfirmSelectedTrip}
                  className="w-full rounded-md bg-[#AC402A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#913421] disabled:cursor-not-allowed disabled:bg-[#D1D5DB] disabled:text-[#4B5563]"
                >
                  {assigning ? "Confirming…" : "Confirm assignment"}
                </button>
              </div>
            </div>

            {!selectedTripItem.compatibility.compatible ? (
              <p className="text-xs text-[#991B1B]">
                Only a compatible trip in the same route direction with sufficient
                remaining capacity and valid receiving cutoff can be confirmed.
              </p>
            ) : null}
          </form>
        </section>
      ) : null}

      {/* Separated secondary destructive controls */}
      <details className="rounded-lg border border-border bg-white p-4">
        <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#991B1B]">
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Destructive actions — Delete delivery request</span>
        </summary>
        <div className="mt-3 space-y-3 border-t border-border pt-3 text-xs text-[#4B616E]">
          <p>
            Linked shipments:{" "}
            <strong className="text-[#142D3B]">
              {deleteImpact.assignedCount} assigned
            </strong>
            ,{" "}
            <strong className="text-[#142D3B]">
              {deleteImpact.pickedUpCount} picked up
            </strong>
            ,{" "}
            <strong className="text-[#142D3B]">
              {deleteImpact.deliveredCount} delivered
            </strong>
            ,{" "}
            <strong className="text-[#142D3B]">
              {deleteImpact.canceledCount} canceled
            </strong>
            .
          </p>
          <p>
            Deleting cancels any pre-pickup assigned shipment (restoring trip
            capacity) and preserves shipment snapshots.
          </p>
          {deleteImpact.blockReason ? (
            <p className="font-medium text-[#991B1B]">
              {deleteImpact.blockReason}
            </p>
          ) : (
            <button
              type="button"
              disabled={deleting}
              onClick={handleDeleteRequest}
              className="rounded-md bg-[#991B1B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#7f1616] disabled:opacity-60"
            >
              {deleting ? "Deleting…" : `Confirm delete ${reqData.referenceCode}`}
            </button>
          )}
        </div>
      </details>
    </div>
  );
}
