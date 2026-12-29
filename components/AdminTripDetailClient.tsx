"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ApplicationStatus, Profile, Shipment, Trip } from "@/db/schema";
import { useAdminHref } from "@/components/AdminBasePathContext";
import { AdminContactMenu } from "@/components/AdminContactMenu";
import {
  computeArrivalOnDepartureChange,
  getArrivalCountryOptions,
  HOME_COUNTRY,
  RouteEndpointFields,
  type RouteCountryOption,
} from "@/components/RouteCountryFields";
import { ShipmentStageBadge, StatusBadge } from "@/components/StatusBadge";
import { APPLICATION_STATUSES } from "@/lib/constants/locations";
import { formatDecimalDisplay, formatRmb } from "@/lib/domain/format";

interface DeleteImpact {
  canDelete: boolean;
  blockReason: string | null;
  assignedCount: number;
  pickedUpCount: number;
  deliveredCount: number;
  canceledCount: number;
}

export function AdminTripDetailClient({
  initialTrip,
  traveler,
  initialShipments,
  initialDeleteImpact,
  homeCountry = HOME_COUNTRY,
  partnerCountries = [],
  returnTo,
  adminBasePath,
}: {
  initialTrip: Trip;
  traveler: Profile;
  initialShipments: Shipment[];
  initialDeleteImpact: DeleteImpact;
  homeCountry?: RouteCountryOption;
  partnerCountries?: RouteCountryOption[];
  returnTo: string;
  adminBasePath?: string;
}) {
  const router = useRouter();
  const adminHref = useAdminHref(adminBasePath);
  const [trip, setTrip] = useState(initialTrip);
  const [shipmentsList, setShipmentsList] = useState(initialShipments);
  const [deleteImpact, setDeleteImpact] = useState(initialDeleteImpact);

  const [status, setStatus] = useState<ApplicationStatus>(initialTrip.status);
  const [releaseUnpicked, setReleaseUnpicked] = useState(true);
  const [adminNotes, setAdminNotes] = useState(initialTrip.adminNotes);

  const [editing, setEditing] = useState(false);
  const [departureCountry, setDepartureCountry] = useState(
    initialTrip.departureCountryCode ?? ""
  );
  const [departureCity, setDepartureCity] = useState(initialTrip.departureCity);
  const [receivingAddress, setReceivingAddress] = useState(
    initialTrip.receivingAddress
  );
  const [receivingCutoffDate, setReceivingCutoffDate] = useState(
    initialTrip.receivingCutoffDate
  );
  const [departureDate, setDepartureDate] = useState(initialTrip.departureDate);
  const [departureFlightNumber, setDepartureFlightNumber] = useState(
    initialTrip.departureFlightNumber
  );
  const [arrivalCountry, setArrivalCountry] = useState(
    initialTrip.arrivalCountryCode ?? ""
  );
  const [arrivalCity, setArrivalCity] = useState(initialTrip.arrivalCity);
  const [arrivalDate, setArrivalDate] = useState(initialTrip.arrivalDate);
  const [arrivalFlightNumber, setArrivalFlightNumber] = useState(
    initialTrip.arrivalFlightNumber
  );
  const [totalCapacityKg, setTotalCapacityKg] = useState(
    initialTrip.totalCapacityKg
  );
  const [pricePerKgRmb, setPricePerKgRmb] = useState(initialTrip.pricePerKgRmb);
  const [requirements, setRequirements] = useState(initialTrip.requirements);

  const [busy, setBusy] = useState(false);
  const [shipmentBusyId, setShipmentBusyId] = useState<string | null>(null);
  const [confirmCancelShipmentId, setConfirmCancelShipmentId] = useState<
    string | null
  >(null);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function refreshFromServer() {
    const res = await fetch(`/api/admin/trips/${trip.id}`, {
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = await res.json();
    setTrip(data.trip);
    setStatus(data.trip.status);
    setAdminNotes(data.trip.adminNotes);
    setDepartureCountry(data.trip.departureCountryCode ?? "");
    setArrivalCountry(data.trip.arrivalCountryCode ?? "");
    setTotalCapacityKg(data.trip.totalCapacityKg);
    setPricePerKgRmb(data.trip.pricePerKgRmb);
    setShipmentsList(data.shipments);
    setDeleteImpact(data.deleteImpact);
    router.refresh();
  }

  async function handleSaveStatusAndNotes(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/trips/${trip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          adminNotes,
          releaseUnpickedShipments:
            status === "Failed" ? releaseUnpicked : false,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Failed to update trip.",
        });
        return;
      }
      await refreshFromServer();
      const extra: string[] = [];
      if (body.releasedCount > 0) {
        extra.push(
          `${body.releasedCount} pre-pickup shipment(s) released for reassignment`
        );
      }
      if (body.flaggedForManualResolutionCount > 0) {
        extra.push(
          `${body.flaggedForManualResolutionCount} picked-up shipment(s) flagged for manual resolution`
        );
      }
      setBanner({
        type: "success",
        text:
          extra.length > 0
            ? `Trip saved. ${extra.join("; ")}.`
            : "Trip status and private notes saved.",
      });
    } catch {
      setBanner({ type: "error", text: "Network error while saving." });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/trips/${trip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departureCountry,
          departureCity,
          receivingAddress,
          receivingCutoffDate,
          departureDate,
          departureFlightNumber,
          arrivalCountry,
          arrivalCity,
          arrivalDate,
          arrivalFlightNumber,
          totalCapacityKg,
          pricePerKgRmb,
          requirements,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Could not update trip details.",
        });
        return;
      }
      setEditing(false);
      await refreshFromServer();
      setBanner({ type: "success", text: "Trip details updated." });
    } catch {
      setBanner({ type: "error", text: "Network error while updating trip." });
    } finally {
      setBusy(false);
    }
  }

  async function handleShipmentAction(
    shipmentId: string,
    action: "mark_picked_up" | "mark_delivered" | "cancel_before_pickup"
  ) {
    setShipmentBusyId(shipmentId);
    setBanner(null);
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
        return;
      }
      setConfirmCancelShipmentId(null);
      await refreshFromServer();
      setBanner({ type: "success", text: "Shipment updated." });
    } catch {
      setBanner({ type: "error", text: "Network error." });
    } finally {
      setShipmentBusyId(null);
    }
  }

  async function handleDeleteTrip() {
    setDeleting(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/trips/${trip.id}`, {
        method: "DELETE",
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Could not delete trip.",
        });
        setDeleting(false);
        return;
      }
      router.push(returnTo);
      router.refresh();
    } catch {
      setBanner({ type: "error", text: "Network error while deleting trip." });
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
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
                Traveler trips
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-mono font-semibold text-[#142D3B]">
              {trip.referenceCode}
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="tabular-nums font-mono text-2xl font-semibold tracking-tight text-[#142D3B]">
                {trip.referenceCode}
              </h1>
              <StatusBadge status={trip.status} />
            </div>
            <p className="mt-1 text-base font-medium text-[#142D3B]">
              {trip.departureCity}, {trip.departureCountry} →{" "}
              {trip.arrivalCity}, {trip.arrivalCountry}
            </p>
          </div>
        </div>
      </div>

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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <section className="rounded-lg border border-border bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#4B616E]">
                  Traveler details
                </p>
                <p className="mt-1 text-base font-semibold text-[#142D3B]">
                  {traveler.fullName}{" "}
                  <span className="text-xs font-normal text-[#4B616E]">
                    @{traveler.username}
                  </span>
                </p>
              </div>
              <AdminContactMenu
                person={traveler}
                buttonLabel="Contact traveler"
                roleLabel="Traveler"
                align="right"
                prefillMessage={`Hello ${traveler.fullName}, regarding your CNPassengers trip ${trip.referenceCode}.`}
              />
            </div>

            {trip.routeReviewRequired ? (
              <div
                role="alert"
                className="mt-4 rounded-md border border-[#F59E0B]/40 bg-[#FEF3C7] px-3.5 py-2.5 text-xs text-[#78350F]"
              >
                <strong>Route review required:</strong>{" "}
                {trip.routeReviewReason ||
                  "Historical route needs admin review before new assignments."}{" "}
                Edit the trip route with enabled countries to clear this flag.
              </div>
            ) : null}

            {!editing ? (
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#546A76]">
                    Trip details
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="text-xs font-medium text-[#142D3B] underline hover:text-[#AC402A]"
                  >
                    Edit details
                  </button>
                </div>

                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-[#546A76]">Capacity</dt>
                    <dd className="tabular-nums font-semibold text-[#142D3B]">
                      {formatDecimalDisplay(trip.remainingCapacityKg)} kg left of{" "}
                      {formatDecimalDisplay(trip.totalCapacityKg)} kg
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#546A76]">Advertised rate</dt>
                    <dd className="tabular-nums font-semibold text-[#142D3B]">
                      {formatRmb(trip.pricePerKgRmb)}/kg
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#546A76]">Departure flight</dt>
                    <dd className="tabular-nums text-[#142D3B]">
                      {trip.departureDate} · {trip.departureFlightNumber}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#546A76]">Arrival flight</dt>
                    <dd className="tabular-nums text-[#142D3B]">
                      {trip.arrivalDate} · {trip.arrivalFlightNumber}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#546A76]">
                      Last date to receive goods
                    </dt>
                    <dd className="tabular-nums text-[#142D3B]">
                      {trip.receivingCutoffDate}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[#546A76]">
                      Receiving address
                    </dt>
                    <dd className="whitespace-pre-line text-[#142D3B]">
                      {trip.receivingAddress}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[#546A76]">Requirements</dt>
                    <dd className="whitespace-pre-line text-[#142D3B]">
                      {trip.requirements || "None listed."}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
                <RouteEndpointFields
                  countryLabel="Departure country"
                  cityLabel="Departure city"
                  countryValue={departureCountry}
                  cityValue={departureCity}
                  onCountryChange={(code) => {
                    setDepartureCountry(code);
                    setArrivalCountry((prev) =>
                      computeArrivalOnDepartureChange(
                        code,
                        prev,
                        partnerCountries
                      )
                    );
                  }}
                  onCityChange={setDepartureCity}
                  options={
                    partnerCountries.length === 0
                      ? []
                      : [homeCountry, ...partnerCountries]
                  }
                  disabledCountry={partnerCountries.length === 0}
                  emptyOptionLabel={
                    partnerCountries.length === 0
                      ? "No international routes are available yet"
                      : "Select departure country…"
                  }
                />
                <div>
                  <label className="block text-xs font-medium text-[#142D3B]">
                    Receiving address
                  </label>
                  <textarea
                    rows={2}
                    value={receivingAddress}
                    onChange={(e) => setReceivingAddress(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-md border border-[#D4CEC2] px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-[#142D3B]">
                      Cutoff date
                    </label>
                    <input
                      type="date"
                      value={receivingCutoffDate}
                      onChange={(e) => setReceivingCutoffDate(e.target.value)}
                      required
                      className="tabular-nums mt-1 block w-full rounded-md border border-[#D4CEC2] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#142D3B]">
                      Departure date
                    </label>
                    <input
                      type="date"
                      value={departureDate}
                      onChange={(e) => setDepartureDate(e.target.value)}
                      required
                      className="tabular-nums mt-1 block w-full rounded-md border border-[#D4CEC2] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#142D3B]">
                      Dep flight #
                    </label>
                    <input
                      type="text"
                      value={departureFlightNumber}
                      onChange={(e) => setDepartureFlightNumber(e.target.value)}
                      required
                      className="mt-1 block w-full rounded-md border border-[#D4CEC2] px-2.5 py-1.5 text-sm uppercase"
                    />
                  </div>
                </div>
                <RouteEndpointFields
                  countryLabel="Arrival country"
                  cityLabel="Arrival city"
                  countryValue={arrivalCountry}
                  cityValue={arrivalCity}
                  onCountryChange={setArrivalCountry}
                  onCityChange={setArrivalCity}
                  options={getArrivalCountryOptions(
                    departureCountry,
                    homeCountry,
                    partnerCountries
                  )}
                  disabledCountry={
                    partnerCountries.length === 0 ||
                    (departureCountry !== "" &&
                      departureCountry !== homeCountry.code)
                  }
                  emptyOptionLabel={
                    departureCountry === homeCountry.code
                      ? "Select enabled partner country…"
                      : "Select departure country first"
                  }
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#142D3B]">
                      Arrival date
                    </label>
                    <input
                      type="date"
                      value={arrivalDate}
                      onChange={(e) => setArrivalDate(e.target.value)}
                      required
                      className="tabular-nums mt-1 block w-full rounded-md border border-[#D4CEC2] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#142D3B]">
                      Arr flight #
                    </label>
                    <input
                      type="text"
                      value={arrivalFlightNumber}
                      onChange={(e) => setArrivalFlightNumber(e.target.value)}
                      required
                      className="mt-1 block w-full rounded-md border border-[#D4CEC2] px-2.5 py-1.5 text-sm uppercase"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#142D3B]">
                      Total capacity (kg)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.1"
                      value={totalCapacityKg}
                      onChange={(e) => setTotalCapacityKg(e.target.value)}
                      required
                      className="tabular-nums mt-1 block w-full rounded-md border border-[#D4CEC2] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#142D3B]">
                      Rate (RMB/kg)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.1"
                      value={pricePerKgRmb}
                      onChange={(e) => setPricePerKgRmb(e.target.value)}
                      required
                      className="tabular-nums mt-1 block w-full rounded-md border border-[#D4CEC2] px-2.5 py-1.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#142D3B]">
                    Requirements
                  </label>
                  <textarea
                    rows={2}
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-[#D4CEC2] px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-md bg-[#142D3B] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Save changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="rounded-md border border-[#D4CEC2] px-3 py-1.5 text-xs font-medium text-[#4B616E]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <form
              onSubmit={handleSaveStatusAndNotes}
              className="mt-6 space-y-3 border-t border-[#E2DDD2] pt-4"
            >
              <div>
                <label
                  htmlFor="trip-status-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#546A76]"
                >
                  Application status (independent)
                </label>
                <select
                  id="trip-status-select"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as ApplicationStatus)
                  }
                  className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
                >
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {status === "Failed" ? (
                <label className="flex items-start gap-2 rounded-md border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                  <input
                    type="checkbox"
                    checked={releaseUnpicked}
                    onChange={(e) => setReleaseUnpicked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#AC402A]"
                  />
                  <span>
                    Release pre-pickup (Assigned) shipments so those customer
                    requests can be reassigned to another trip without
                    re-applying. Post-pickup shipments remain flagged for manual
                    resolution.
                  </span>
                </label>
              ) : null}

              <div>
                <label
                  htmlFor="trip-admin-notes"
                  className="block text-xs font-semibold uppercase tracking-wider text-ink-subtle"
                >
                  Private admin notes
                </label>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Visible only to admins — never shown to travelers or customers.
                </p>
                <textarea
                  id="trip-admin-notes"
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-md bg-[#142D3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0e202a] disabled:opacity-60"
              >
                {busy ? "Saving…" : "Save status & private notes"}
              </button>
            </form>
          </section>

          <details className="rounded-lg border border-border bg-white p-4">
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-[#991B1B]">
              Destructive actions — Delete trip
            </summary>
            <div className="mt-3 space-y-3 border-t border-[#E2DDD2] pt-3 text-xs text-[#4B616E]">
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
                Deleting cancels pre-pickup assigned shipments (freeing requests
                for reassignment) and preserves shipment history records.
              </p>
              {deleteImpact.blockReason ? (
                <p className="font-medium text-[#991B1B]">
                  {deleteImpact.blockReason}
                </p>
              ) : (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteTrip}
                  className="rounded-md bg-[#991B1B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#7f1616] disabled:opacity-60"
                >
                  {deleting ? "Deleting…" : `Confirm delete ${trip.referenceCode}`}
                </button>
              )}
            </div>
          </details>
        </div>

        {/* Linked shipments */}
        <div className="space-y-4 lg:col-span-6">
          <section className="rounded-lg border border-border bg-white p-5">
            <h2 className="text-base font-semibold text-[#142D3B]">
              Shipments on this trip ({shipmentsList.length})
            </h2>
            <p className="mt-1 text-xs text-[#4B616E]">
              Each shipment keeps its agreed weight and RMB/kg rate fixed from
              confirmation.
            </p>

            {shipmentsList.length === 0 ? (
              <p className="mt-4 text-sm text-[#4B616E]">
                No shipments assigned to this trip yet. Open an unmatched
                delivery request to assign it here.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {shipmentsList.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-md border border-border bg-surface-subtle p-4 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Link
                          href={adminHref(`/shipments/${s.id}`)}
                          prefetch={false}
                          className="tabular-nums font-mono font-semibold text-[#AC402A] underline"
                        >
                          {s.referenceCode}
                        </Link>
                        <ShipmentStageBadge stage={s.stage} />
                      </div>
                      <Link
                        href={adminHref(`/shipments/${s.id}`)}
                        prefetch={false}
                        className="rounded-md border border-[#142D3B] bg-white px-2.5 py-1 text-xs font-semibold text-[#142D3B] hover:bg-[#142D3B] hover:text-white"
                      >
                        Open shipment
                      </Link>
                    </div>

                    <p className="mt-1.5 text-xs text-[#4B616E]">
                      Request:{" "}
                      {s.requestId ? (
                        <Link
                          href={adminHref(`/requests/${s.requestId}`)}
                          prefetch={false}
                          className="tabular-nums font-mono font-semibold text-[#142D3B] underline hover:text-[#AC402A]"
                        >
                          {s.requestRefSnapshot}
                        </Link>
                      ) : (
                        <span className="font-mono">{s.requestRefSnapshot}</span>
                      )}{" "}
                      ({s.customerNameSnapshot})
                    </p>
                    <p className="tabular-nums mt-1 font-medium text-[#142D3B]">
                      {formatDecimalDisplay(s.agreedWeightKg)} kg ×{" "}
                      {formatRmb(s.agreedPricePerKgRmb)}/kg ={" "}
                      {formatRmb(s.baseDeliveryPriceRmb)}
                    </p>

                    {s.needsManualResolution ? (
                      <p className="mt-2 rounded border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-1.5 text-xs text-[#991B1B]">
                        Manual resolution required (post-pickup failure).
                      </p>
                    ) : null}

                    {s.cancelReason ? (
                      <p className="mt-1 text-xs text-[#546A76]">
                        Reason: {s.cancelReason}
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {s.stage === "assigned" ? (
                        <>
                          <button
                            type="button"
                            disabled={shipmentBusyId === s.id}
                            onClick={() =>
                              handleShipmentAction(s.id, "mark_picked_up")
                            }
                            className="rounded-md bg-[#142D3B] px-3 py-1 text-xs font-semibold text-white"
                          >
                            Mark picked up
                          </button>
                          {confirmCancelShipmentId === s.id ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={shipmentBusyId === s.id}
                                onClick={() =>
                                  handleShipmentAction(
                                    s.id,
                                    "cancel_before_pickup"
                                  )
                                }
                                className="cursor-pointer rounded-md bg-danger-text px-3 py-1 text-xs font-semibold text-white hover:bg-[#7F1616] disabled:opacity-60"
                              >
                                {shipmentBusyId === s.id
                                  ? "Canceling…"
                                  : `Confirm cancel ${s.referenceCode}`}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmCancelShipmentId(null)}
                                className="cursor-pointer rounded-md border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted"
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={shipmentBusyId === s.id}
                              onClick={() => setConfirmCancelShipmentId(s.id)}
                              className="cursor-pointer rounded-md border border-danger-border bg-surface px-3 py-1 text-xs font-semibold text-danger-text hover:bg-danger-bg"
                            >
                              Cancel before pickup
                            </button>
                          )}
                        </>
                      ) : null}
                      {s.stage === "picked_up" ? (
                        <button
                          type="button"
                          disabled={shipmentBusyId === s.id}
                          onClick={() =>
                            handleShipmentAction(s.id, "mark_delivered")
                          }
                          className="rounded-md bg-[#065F46] px-3 py-1 text-xs font-semibold text-white"
                        >
                          Mark delivered
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
