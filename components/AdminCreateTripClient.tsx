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
import { tripCreateSchema } from "@/lib/validation/schemas";

export function AdminCreateTripClient({
  travelers,
  homeCountry = HOME_COUNTRY,
  partnerCountries = [],
  adminBasePath,
}: {
  travelers: Profile[];
  homeCountry?: RouteCountryOption;
  partnerCountries?: RouteCountryOption[];
  adminBasePath?: string;
}) {
  const adminHref = useAdminHref(adminBasePath);
  const noRoutesAvailable = partnerCountries.length === 0;
  const departureOptions = noRoutesAvailable
    ? []
    : [homeCountry, ...partnerCountries];
  const [travelerProfileId, setTravelerProfileId] = useState(
    travelers[0]?.id ?? ""
  );
  const [departureCountry, setDepartureCountry] = useState("");
  const [departureCity, setDepartureCity] = useState("");
  const [receivingAddress, setReceivingAddress] = useState("");
  const [receivingCutoffDate, setReceivingCutoffDate] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [departureFlightNumber, setDepartureFlightNumber] = useState("");
  const [arrivalCountry, setArrivalCountry] = useState("");
  const [arrivalCity, setArrivalCity] = useState("");
  const [arrivalDate, setArrivalDate] = useState("");
  const [arrivalFlightNumber, setArrivalFlightNumber] = useState("");
  const [totalCapacityKg, setTotalCapacityKg] = useState("");
  const [pricePerKgRmb, setPricePerKgRmb] = useState("");
  const [requirements, setRequirements] = useState("");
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
    if (!travelerProfileId) {
      setError("Select an active traveler account.");
      return;
    }

    const parsed = tripCreateSchema.safeParse({
      departureCountry,
      departureCity,
      receivingAddress,
      departureDate,
      departureFlightNumber,
      receivingCutoffDate,
      arrivalCountry,
      arrivalCity,
      arrivalDate,
      arrivalFlightNumber,
      totalCapacityKg,
      pricePerKgRmb,
      requirements,
    });
    if (!parsed.success) {
      const first = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
      setError(first || "Please verify all fields.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/admin/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          travelerProfileId,
          adminNotes,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error || "Could not create trip.");
        return;
      }
      setCreated(body.trip);
    } catch {
      setError("Network error while creating trip.");
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <div className="rounded-lg border border-[#E2DDD2] bg-white p-6 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#AC402A]">
          Trip created
        </p>
        <p className="mt-2 font-mono text-xl font-semibold text-[#142D3B]">
          {created.referenceCode}
        </p>
        <div className="mt-5 flex gap-3">
          <Link
            href={adminHref(`/trips/${created.id}`)}
            prefetch={false}
            className="rounded-md bg-[#AC402A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#913421]"
          >
            Open trip
          </Link>
          <Link
            href={adminHref("/trips")}
            prefetch={false}
            className="rounded-md border border-[#D4CEC2] bg-white px-4 py-2 text-sm font-medium text-[#142D3B]"
          >
            Back to Trips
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
          htmlFor="admin-trip-traveler"
          className="block text-sm font-medium text-[#142D3B]"
        >
          Traveler account
        </label>
        <select
          id="admin-trip-traveler"
          value={travelerProfileId}
          onChange={(e) => setTravelerProfileId(e.target.value)}
          required
          className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
        >
          {travelers.length === 0 ? (
            <option value="">No active traveler accounts</option>
          ) : (
            travelers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.fullName} (@{t.username}) — {t.phoneE164}
              </option>
            ))
          )}
        </select>
      </div>

      <RouteEndpointFields
        countryLabel="Departure country"
        cityLabel="Departure city"
        countryValue={departureCountry}
        cityValue={departureCity}
        onCountryChange={(code) => {
          setDepartureCountry(code);
          setArrivalCountry((prev) =>
            computeArrivalOnDepartureChange(code, prev, partnerCountries)
          );
        }}
        onCityChange={setDepartureCity}
        options={departureOptions}
        disabledCountry={noRoutesAvailable}
        emptyOptionLabel={
          noRoutesAvailable
            ? "No international routes are available yet"
            : "Select departure country…"
        }
      />

      <div>
        <label
          htmlFor="admin-trip-addr"
          className="block text-sm font-medium text-[#142D3B]"
        >
          Receiving address
        </label>
        <textarea
          id="admin-trip-addr"
          rows={2}
          value={receivingAddress}
          onChange={(e) => setReceivingAddress(e.target.value)}
          required
          className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="block text-sm font-medium text-[#142D3B]">
            Last receiving date
          </label>
          <input
            type="date"
            value={receivingCutoffDate}
            onChange={(e) => setReceivingCutoffDate(e.target.value)}
            required
            className="tabular-nums mt-1.5 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#142D3B]">
            Departure flight date
          </label>
          <input
            type="date"
            value={departureDate}
            onChange={(e) => setDepartureDate(e.target.value)}
            required
            className="tabular-nums mt-1.5 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#142D3B]">
            Departure flight number
          </label>
          <input
            type="text"
            value={departureFlightNumber}
            onChange={(e) => setDepartureFlightNumber(e.target.value)}
            required
            className="tabular-nums mt-1.5 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm uppercase"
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
          noRoutesAvailable ||
          (departureCountry !== "" && departureCountry !== homeCountry.code)
        }
        emptyOptionLabel={
          departureCountry === homeCountry.code
            ? "Select enabled partner country…"
            : "Select departure country first"
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-[#142D3B]">
            Arrival flight date
          </label>
          <input
            type="date"
            value={arrivalDate}
            onChange={(e) => setArrivalDate(e.target.value)}
            required
            className="tabular-nums mt-1.5 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#142D3B]">
            Arrival flight number
          </label>
          <input
            type="text"
            value={arrivalFlightNumber}
            onChange={(e) => setArrivalFlightNumber(e.target.value)}
            required
            className="tabular-nums mt-1.5 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm uppercase"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-[#142D3B]">
            Total capacity (kg)
          </label>
          <input
            type="number"
            step="0.01"
            min="0.1"
            value={totalCapacityKg}
            onChange={(e) => setTotalCapacityKg(e.target.value)}
            required
            className="tabular-nums mt-1.5 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#142D3B]">
            Price per kg (RMB)
          </label>
          <input
            type="number"
            step="0.01"
            min="0.1"
            value={pricePerKgRmb}
            onChange={(e) => setPricePerKgRmb(e.target.value)}
            required
            className="tabular-nums mt-1.5 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-[#142D3B]">
          Requirements
        </label>
        <textarea
          rows={2}
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          placeholder="e.g., Maximum 3 phones, No cosmetics"
          className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-[#142D3B]">
          Private admin notes (optional)
        </label>
        <textarea
          rows={2}
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm"
        />
      </div>

      <div className="flex justify-end gap-3">
        <Link
          href={adminHref("/trips")}
          prefetch={false}
          className="rounded-md border border-[#D4CEC2] bg-white px-4 py-2 text-sm font-medium text-[#142D3B]"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={busy || travelers.length === 0 || noRoutesAvailable}
          className="rounded-md bg-[#AC402A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#913421] disabled:opacity-60"
        >
          {busy ? "Creating…" : "Create trip"}
        </button>
      </div>
    </form>
  );
}
