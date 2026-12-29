"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminHref } from "@/components/AdminBasePathContext";
import { AdminContactMenu } from "@/components/AdminContactMenu";
import { ShipmentStageBadge, StatusBadge } from "@/components/StatusBadge";
import type { DeliveryRequest, Profile, Shipment, Trip } from "@/db/schema";
import { formatDecimalDisplay, formatRmb } from "@/lib/domain/format";

function formatTimestamp(value: Date | string | null): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminShipmentDetailClient({
  initialShipment,
  initialRequest,
  customer,
  initialTrip,
  traveler,
  returnTo,
  adminBasePath,
}: {
  initialShipment: Shipment;
  initialRequest: DeliveryRequest | null;
  customer: Profile | null;
  initialTrip: Trip | null;
  traveler: Profile | null;
  returnTo: string;
  adminBasePath?: string;
}) {
  const router = useRouter();
  const adminHref = useAdminHref(adminBasePath);
  const [shipment, setShipment] = useState(initialShipment);
  const [resolutionNotes, setResolutionNotes] = useState(
    initialShipment.resolutionNotes
  );
  const [needsManualResolution, setNeedsManualResolution] = useState(
    initialShipment.needsManualResolution
  );
  const [cancelReason, setCancelReason] = useState("");
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function runAction(
    action:
      | "mark_picked_up"
      | "mark_delivered"
      | "cancel_before_pickup"
      | "update_resolution"
  ) {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/shipments/${shipment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          cancelReason:
            action === "cancel_before_pickup"
              ? cancelReason.trim() || "Canceled before pickup by admin"
              : undefined,
          resolutionNotes:
            action === "update_resolution" ? resolutionNotes : undefined,
          needsManualResolution:
            action === "update_resolution" ? needsManualResolution : undefined,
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

      setShipment(body.shipment);
      setResolutionNotes(body.shipment.resolutionNotes);
      setNeedsManualResolution(body.shipment.needsManualResolution);
      setConfirmCancelOpen(false);
      router.refresh();

      setBanner({
        type: "success",
        text:
          action === "cancel_before_pickup"
            ? "Shipment canceled before pickup, trip capacity restored, and request returned for matching if still open."
            : action === "mark_picked_up"
              ? "Shipment marked as picked up."
              : action === "mark_delivered"
                ? "Shipment marked as delivered."
                : "Resolution notes updated.",
      });
    } catch {
      setBanner({
        type: "error",
        text: "Network error while updating shipment.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb + Header */}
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
                Shipments
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-mono font-semibold text-[#142D3B]">
              {shipment.referenceCode}
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="tabular-nums font-mono text-2xl font-semibold tracking-tight text-[#142D3B]">
                {shipment.referenceCode}
              </h1>
              <ShipmentStageBadge stage={shipment.stage} />
              {shipment.needsManualResolution ? (
                <span className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-semibold text-[#991B1B]">
                  Manual resolution needed
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-[#4B616E]">{shipment.routeSnapshot}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {shipment.stage === "assigned" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction("mark_picked_up")}
                className="rounded-md bg-[#AC402A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#913421] disabled:opacity-60"
              >
                Mark picked up
              </button>
            ) : null}
            {shipment.stage === "picked_up" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction("mark_delivered")}
                className="rounded-md bg-[#065F46] px-4 py-2 text-sm font-semibold text-white hover:bg-[#054c38] disabled:opacity-60"
              >
                Mark delivered
              </button>
            ) : null}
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

      {/* Parties side-by-side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Customer & Request card */}
        <section className="rounded-lg border border-border bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3.5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#4B616E]">
                Customer &amp; Request
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {initialRequest ? (
                  <Link
                    href={adminHref(`/requests/${initialRequest.id}`)}
                    prefetch={false}
                    className="tabular-nums font-mono text-base font-semibold text-[#AC402A] underline"
                  >
                    {shipment.requestRefSnapshot}
                  </Link>
                ) : (
                  <span className="tabular-nums font-mono text-base font-semibold text-[#142D3B]">
                    {shipment.requestRefSnapshot}
                  </span>
                )}
                {initialRequest ? (
                  <StatusBadge status={initialRequest.status} />
                ) : null}
              </div>
            </div>

            {customer ? (
              <AdminContactMenu
                person={customer}
                buttonLabel="Contact customer"
                roleLabel="Customer"
                align="right"
                prefillMessage={`Hello ${customer.fullName}, regarding shipment ${shipment.referenceCode} (${shipment.requestRefSnapshot}).`}
              />
            ) : null}
          </div>

          <div className="mt-4 space-y-2.5 text-sm">
            <div>
              <span className="text-xs text-[#4B616E]">Customer: </span>
              <span className="font-medium text-[#142D3B]">
                {customer?.fullName ?? shipment.customerNameSnapshot}
              </span>
            </div>
            {initialRequest ? (
              <>
                <div>
                  <span className="text-xs text-[#4B616E]">Goods: </span>
                  <span className="text-[#142D3B]">
                    {initialRequest.goodsDescription}
                  </span>
                </div>
                <details className="rounded-md border border-border bg-surface-subtle px-3 py-2 text-xs">
                  <summary className="cursor-pointer font-medium text-[#142D3B]">
                    View pickup &amp; delivery addresses
                  </summary>
                  <div className="mt-2 space-y-1.5 text-[#4B616E]">
                    <p>
                      <strong className="text-[#142D3B]">Pickup:</strong>{" "}
                      {initialRequest.pickupAddress}
                    </p>
                    <p>
                      <strong className="text-[#142D3B]">Delivery:</strong>{" "}
                      {initialRequest.destinationAddress}
                    </p>
                  </div>
                </details>
              </>
            ) : (
              <p className="text-xs text-[#4B616E]">
                Linked request record was removed; snapshot details preserved.
              </p>
            )}
          </div>
        </section>

        {/* Traveler & Trip card */}
        <section className="rounded-lg border border-border bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3.5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#4B616E]">
                Traveler &amp; Trip
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {initialTrip ? (
                  <Link
                    href={adminHref(`/trips/${initialTrip.id}`)}
                    prefetch={false}
                    className="tabular-nums font-mono text-base font-semibold text-[#AC402A] underline"
                  >
                    {shipment.tripRefSnapshot}
                  </Link>
                ) : (
                  <span className="tabular-nums font-mono text-base font-semibold text-[#142D3B]">
                    {shipment.tripRefSnapshot}
                  </span>
                )}
                {initialTrip ? <StatusBadge status={initialTrip.status} /> : null}
              </div>
            </div>

            {traveler ? (
              <AdminContactMenu
                person={traveler}
                buttonLabel="Contact traveler"
                roleLabel="Traveler"
                align="right"
                prefillMessage={`Hello ${traveler.fullName}, regarding shipment ${shipment.referenceCode} (${shipment.tripRefSnapshot}).`}
              />
            ) : null}
          </div>

          <div className="mt-4 space-y-2.5 text-sm">
            <div>
              <span className="text-xs text-[#4B616E]">Traveler: </span>
              <span className="font-medium text-[#142D3B]">
                {traveler?.fullName ?? shipment.travelerNameSnapshot}
              </span>
            </div>
            {initialTrip ? (
              <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                <div>
                  <dt className="text-[#4B616E]">Receiving cutoff</dt>
                  <dd className="tabular-nums font-semibold text-[#142D3B]">
                    {initialTrip.receivingCutoffDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4B616E]">Departure date</dt>
                  <dd className="tabular-nums font-semibold text-[#142D3B]">
                    {initialTrip.departureDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4B616E]">Remaining kg</dt>
                  <dd className="tabular-nums font-semibold text-[#142D3B]">
                    {formatDecimalDisplay(initialTrip.remainingCapacityKg)} kg
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-xs text-[#4B616E]">
                Linked trip record was removed; snapshot details preserved.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Agreed Terms & Timeline */}
      <section className="rounded-lg border border-border bg-surface p-5">
        <h2 className="text-base font-semibold text-ink">
          Agreed shipment terms &amp; milestones
        </h2>

        <dl className="mt-4 grid grid-cols-1 gap-4 rounded-md border border-border bg-surface-subtle p-4 sm:grid-cols-4">
          <div>
            <dt className="text-xs text-[#4B616E]">Agreed weight</dt>
            <dd className="tabular-nums mt-0.5 text-lg font-semibold text-[#142D3B]">
              {formatDecimalDisplay(shipment.agreedWeightKg)} kg
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#4B616E]">Agreed rate</dt>
            <dd className="tabular-nums mt-0.5 text-lg font-semibold text-[#142D3B]">
              {formatRmb(shipment.agreedPricePerKgRmb)}/kg
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#4B616E]">Base delivery price</dt>
            <dd className="tabular-nums mt-0.5 text-lg font-semibold text-[#142D3B]">
              {formatRmb(shipment.baseDeliveryPriceRmb)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#4B616E]">Assigned at</dt>
            <dd className="tabular-nums mt-0.5 text-xs font-medium text-[#142D3B]">
              {formatTimestamp(shipment.assignedAt)}
            </dd>
            {shipment.pickedUpAt ? (
              <dd className="tabular-nums mt-0.5 text-xs text-[#4B616E]">
                Picked up: {formatTimestamp(shipment.pickedUpAt)}
              </dd>
            ) : null}
            {shipment.deliveredAt ? (
              <dd className="tabular-nums mt-0.5 text-xs text-[#065F46]">
                Delivered: {formatTimestamp(shipment.deliveredAt)}
              </dd>
            ) : null}
            {shipment.canceledAt ? (
              <dd className="tabular-nums mt-0.5 text-xs text-[#991B1B]">
                Canceled: {formatTimestamp(shipment.canceledAt)}
              </dd>
            ) : null}
          </div>
        </dl>

        {shipment.cancelReason ? (
          <p className="mt-3 text-xs text-[#4B616E]">
            <strong>Cancel reason:</strong> {shipment.cancelReason}
          </p>
        ) : null}

        {/* Manual resolution & admin notes */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runAction("update_resolution");
          }}
          className="mt-5 space-y-3 border-t border-border pt-4"
        >
          <label className="flex items-center gap-2 text-xs font-medium text-[#142D3B]">
            <input
              type="checkbox"
              checked={needsManualResolution}
              onChange={(e) => setNeedsManualResolution(e.target.checked)}
              className="h-4 w-4 accent-[#AC402A]"
            />
            Flag for manual resolution
          </label>
          <div>
            <label
              htmlFor="shipment-resolution-notes"
              className="block text-xs font-semibold uppercase tracking-wide text-[#4B616E]"
            >
              Private admin notes
            </label>
            <textarea
              id="shipment-resolution-notes"
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Handover details, tracking reference, or manual resolution notes…"
              className="mt-1.5 block w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm text-[#142D3B]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-[#142D3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0e202a] disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save notes"}
          </button>
        </form>
      </section>

      {/* Separated secondary destructive / cancellation action */}
      {shipment.stage === "assigned" ? (
        <section className="rounded-lg border border-border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#991B1B]">
                Cancel assignment before pickup
              </h2>
              <p className="mt-0.5 text-xs text-[#4B616E]">
                Restores {formatDecimalDisplay(shipment.agreedWeightKg)} kg back
                to {shipment.tripRefSnapshot} and returns{" "}
                {shipment.requestRefSnapshot} to the unmatched queue if its
                application status is open.
              </p>
            </div>
            {!confirmCancelOpen ? (
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(true)}
                className="rounded-md border border-[#FCA5A5] bg-white px-3.5 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
              >
                Cancel before pickup
              </button>
            ) : null}
          </div>

          {confirmCancelOpen ? (
            <div className="mt-4 space-y-3 rounded-md border border-[#FCA5A5] bg-[#FEF2F2] p-4">
              <div>
                <label
                  htmlFor="cancel-reason-input"
                  className="block text-xs font-medium text-[#991B1B]"
                >
                  Cancellation reason (optional)
                </label>
                <input
                  id="cancel-reason-input"
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g., Traveler schedule changed before handover"
                  className="mt-1 block w-full rounded-md border border-[#FCA5A5] bg-white px-3 py-1.5 text-xs text-[#142D3B]"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction("cancel_before_pickup")}
                  className="rounded-md bg-[#991B1B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#7f1616] disabled:opacity-60"
                >
                  {busy ? "Canceling…" : `Confirm cancel ${shipment.referenceCode}`}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmCancelOpen(false)}
                  className="rounded-md border border-[#FCA5A5] bg-white px-3.5 py-1.5 text-xs font-medium text-[#991B1B]"
                >
                  Keep shipment
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
