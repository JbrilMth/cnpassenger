"use client";

import Link from "next/link";
import { useState } from "react";
import type { Profile } from "@/db/schema";
import { useAdminHref } from "@/components/AdminBasePathContext";
import {
  computeArrivalOnDepartureChange,
  getArrivalCountryOptions,
  HOME_COUNTRY,
  RouteEndpointFields,
  type RouteCountryOption,
} from "@/components/RouteCountryFields";
import { requestCreateSchema } from "@/lib/validation/schemas";

export function AdminCreateRequestClient({
  customers,
  homeCountry = HOME_COUNTRY,
  partnerCountries = [],
  adminBasePath,
}: {
  customers: Profile[];
  homeCountry?: RouteCountryOption;
  partnerCountries?: RouteCountryOption[];
  adminBasePath?: string;
}) {
  const adminHref = useAdminHref(adminBasePath);
  const noRoutesAvailable = partnerCountries.length === 0;
  const pickupOptions = noRoutesAvailable
    ? []
    : [homeCountry, ...partnerCountries];
  const [customerProfileId, setCustomerProfileId] = useState(
    customers[0]?.id ?? ""
  );
  const [pickupCountry, setPickupCountry] = useState("");
  const [pickupCity, setPickupCity] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [destinationCountry, setDestinationCountry] = useState("");
  const [destinationCity, setDestinationCity] = useState("");
  const [destinationAddress, setDestinationAddress] = useState("");
  const [goodsDescription, setGoodsDescription] = useState("");
  const [requestedWeightKg, setRequestedWeightKg] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    id: string;
    referenceCode: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!customerProfileId) {
      setError("Select an active customer account.");
      return;
    }

    const parsed = requestCreateSchema.safeParse({
      pickupCountry,
      pickupCity,
      pickupAddress,
      destinationCountry,
      destinationCity,
      destinationAddress,
      goodsDescription,
      requestedWeightKg,
    });
    if (!parsed.success) {
      const first = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
      setError(first || "Please check all required fields.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/admin/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          customerProfileId,
          adminNotes,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error || "Could not create request.");
        return;
      }
      setCreated(body.request);
    } catch {
      setError("Network error while creating request.");
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <div className="rounded-lg border border-[#E2DDD2] bg-white p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#AC402A]">
          Request created
        </p>
        <p className="mt-2 font-mono text-xl font-semibold text-[#142D3B]">
          {created.referenceCode}
        </p>
        <div className="mt-5 flex gap-3">
          <Link
            href={adminHref(`/requests/${created.id}`)}
            prefetch={false}
            className="rounded-md bg-[#AC402A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#913421]"
          >
            Open request & match trips
          </Link>
          <Link
            href={adminHref("/requests")}
            prefetch={false}
            className="rounded-md border border-[#D4CEC2] bg-white px-4 py-2 text-sm font-medium text-[#142D3B]"
          >
            Back to Requests
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-lg border border-[#E2DDD2] bg-white p-6 shadow-xs"
    >
      {noRoutesAvailable ? (
        <div
          role="alert"
          className="rounded-md border border-[#F59E0B]/40 bg-[#FEF3C7] px-4 py-3 text-sm font-medium text-[#78350F]"
        >
          No international routes are available yet. Add and enable a partner
          country in Countries first.
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
        >
          {error}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="admin-req-customer"
          className="block text-sm font-medium text-[#142D3B]"
        >
          Customer account
        </label>
        <select
          id="admin-req-customer"
          value={customerProfileId}
          onChange={(e) => setCustomerProfileId(e.target.value)}
          required
          className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
        >
          {customers.length === 0 ? (
            <option value="">No active customer accounts</option>
          ) : (
            customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} (@{c.username}) — {c.phoneE164}
              </option>
            ))
          )}
        </select>
      </div>

      <RouteEndpointFields
        countryLabel="Pickup country"
        cityLabel="Pickup city"
        countryValue={pickupCountry}
        cityValue={pickupCity}
        onCountryChange={(code) => {
          setPickupCountry(code);
          setDestinationCountry((prev) =>
            computeArrivalOnDepartureChange(code, prev, partnerCountries)
          );
        }}
        onCityChange={setPickupCity}
        options={pickupOptions}
        disabledCountry={noRoutesAvailable}
        emptyOptionLabel={
          noRoutesAvailable
            ? "No international routes are available yet"
            : "Select pickup country…"
        }
      />

      <div>
        <label
          htmlFor="admin-req-pickup-addr"
          className="block text-sm font-medium text-[#142D3B]"
        >
          Pickup address
        </label>
        <textarea
          id="admin-req-pickup-addr"
          rows={2}
          value={pickupAddress}
          onChange={(e) => setPickupAddress(e.target.value)}
          required
          className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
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
          noRoutesAvailable ||
          (pickupCountry !== "" && pickupCountry !== homeCountry.code)
        }
        emptyOptionLabel={
          pickupCountry === homeCountry.code
            ? "Select enabled partner country…"
            : "Select pickup country first"
        }
      />

      <div>
        <label
          htmlFor="admin-req-dest-addr"
          className="block text-sm font-medium text-[#142D3B]"
        >
          Full delivery address
        </label>
        <textarea
          id="admin-req-dest-addr"
          rows={2}
          value={destinationAddress}
          onChange={(e) => setDestinationAddress(e.target.value)}
          required
          className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
        />
      </div>

      <div>
        <label
          htmlFor="admin-req-goods"
          className="block text-sm font-medium text-[#142D3B]"
        >
          Goods description
        </label>
        <textarea
          id="admin-req-goods"
          rows={2}
          value={goodsDescription}
          onChange={(e) => setGoodsDescription(e.target.value)}
          required
          className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
        />
      </div>

      <div className="max-w-xs">
        <label
          htmlFor="admin-req-kg"
          className="block text-sm font-medium text-[#142D3B]"
        >
          Requested weight (kg)
        </label>
        <input
          id="admin-req-kg"
          type="number"
          step="0.01"
          min="0.1"
          value={requestedWeightKg}
          onChange={(e) => setRequestedWeightKg(e.target.value)}
          required
          className="tabular-nums mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
        />
      </div>

      <div>
        <label
          htmlFor="admin-req-notes"
          className="block text-sm font-medium text-[#142D3B]"
        >
          Private admin notes (optional)
        </label>
        <textarea
          id="admin-req-notes"
          rows={2}
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
        />
      </div>

      <div className="flex justify-end gap-3">
        <Link
          href={adminHref("/requests")}
          prefetch={false}
          className="rounded-md border border-[#D4CEC2] bg-white px-4 py-2 text-sm font-medium text-[#142D3B]"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={busy || customers.length === 0 || noRoutesAvailable}
          className="rounded-md bg-[#AC402A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#913421] disabled:opacity-60"
        >
          {busy ? "Creating…" : "Create request"}
        </button>
      </div>
    </form>
  );
}
