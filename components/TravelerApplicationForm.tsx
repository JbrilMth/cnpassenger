"use client";

import Link from "next/link";
import { useState } from "react";
import {
  computeArrivalOnDepartureChange,
  getArrivalCountryOptions,
  HOME_COUNTRY,
  resolveCountryDisplayName,
  RouteEndpointFields,
  type RouteCountryOption,
} from "@/components/RouteCountryFields";
import {
  AlertBanner,
  buttonClass,
  fieldClass,
  FieldError,
} from "@/components/ui/primitives";
import {
  createIdempotencyKey,
  formatDecimalDisplay,
  formatRmb,
} from "@/lib/domain/format";
import { tripCreateSchema } from "@/lib/validation/schemas";

interface TravelerTripSuccess {
  id: string;
  referenceCode: string;
  departureCity: string;
  departureCountry: string;
  arrivalCity: string;
  arrivalCountry: string;
}

export function TravelerApplicationForm({
  homeCountry = HOME_COUNTRY,
  partnerCountries = [],
  submitUrl = "/api/traveler/trips",
  backHref = "/traveler",
  backLabel = "View my trips",
  travelerSelector,
}: {
  homeCountry?: RouteCountryOption;
  partnerCountries?: RouteCountryOption[];
  submitUrl?: string;
  backHref?: string;
  backLabel?: string;
  travelerSelector?: React.ReactNode;
}) {
  const noRoutesAvailable = partnerCountries.length === 0;
  const departureCountryOptions = noRoutesAvailable
    ? []
    : [homeCountry, ...partnerCountries];
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [idempotencyKey] = useState(() => createIdempotencyKey());

  // Step 1: Flight and route
  const [departureCountry, setDepartureCountry] = useState("");
  const [departureCity, setDepartureCity] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [departureFlightNumber, setDepartureFlightNumber] = useState("");
  const [arrivalCountry, setArrivalCountry] = useState("");
  const [arrivalCity, setArrivalCity] = useState("");
  const [arrivalDate, setArrivalDate] = useState("");
  const [arrivalFlightNumber, setArrivalFlightNumber] = useState("");

  // Step 2: Receiving address and deadline
  const [receivingAddress, setReceivingAddress] = useState("");
  const [receivingCutoffDate, setReceivingCutoffDate] = useState("");

  // Step 3: Available kilos, price in RMB per kilo, item conditions & final review
  const [totalCapacityKg, setTotalCapacityKg] = useState("");
  const [pricePerKgRmb, setPricePerKgRmb] = useState("");
  const [requirements, setRequirements] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdTrip, setCreatedTrip] = useState<TravelerTripSuccess | null>(
    null
  );

  function validateStep1(): boolean {
    const nextErrors: Record<string, string> = {};
    if (departureCountry.trim().length < 2) {
      nextErrors.departureCountry = "Departure country is required.";
    }
    if (departureCity.trim().length < 1) {
      nextErrors.departureCity = "Departure city is required.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(departureDate)) {
      nextErrors.departureDate = "Departure flight date is required.";
    }
    if (departureFlightNumber.trim().length < 2) {
      nextErrors.departureFlightNumber = "Departure flight number is required.";
    }
    if (arrivalCountry.trim().length < 2) {
      nextErrors.arrivalCountry = "Arrival country is required.";
    }
    if (arrivalCity.trim().length < 1) {
      nextErrors.arrivalCity = "Arrival city is required.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(arrivalDate)) {
      nextErrors.arrivalDate = "Arrival flight date is required.";
    } else if (departureDate && arrivalDate < departureDate) {
      nextErrors.arrivalDate =
        "Arrival date cannot be earlier than departure flight date.";
    }
    if (arrivalFlightNumber.trim().length < 2) {
      nextErrors.arrivalFlightNumber = "Arrival flight number is required.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function validateStep2(): boolean {
    const nextErrors: Record<string, string> = {};
    if (receivingAddress.trim().length < 5) {
      nextErrors.receivingAddress =
        "Please enter the full address where you can receive items.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(receivingCutoffDate)) {
      nextErrors.receivingCutoffDate =
        "Last day you can receive items is required.";
    } else if (departureDate && receivingCutoffDate > departureDate) {
      nextErrors.receivingCutoffDate = `Last day to receive items must be on or before your departure flight date (${departureDate}).`;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    setErrors({});

    const payload = {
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
      idempotencyKey,
    };

    const parsed = tripCreateSchema.safeParse(payload);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const mapped: Record<string, string> = {};
      for (const [key, list] of Object.entries(flat)) {
        if (list?.[0]) mapped[key] = list[0];
      }
      setErrors(mapped);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(submitUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = await res.json();
      if (!res.ok) {
        setServerError(body?.error || "Could not submit your trip.");
        if (body?.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [key, list] of Object.entries(
            body.fieldErrors as Record<string, string[]>
          )) {
            if (list?.[0]) mapped[key] = list[0];
          }
          setErrors(mapped);
        }
        return;
      }

      setCreatedTrip(body.trip);
    } catch {
      setServerError(
        "Network error while saving your trip. Your values have been kept—please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (createdTrip) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Trip submitted
        </p>
        <div className="mt-3 flex flex-wrap items-baseline gap-3">
          <span className="tabular-nums rounded-md border border-ink/20 bg-canvas px-3 py-1 font-mono text-xl font-semibold text-ink">
            {createdTrip.referenceCode}
          </span>
          <span className="text-sm text-ink-muted">
            {createdTrip.departureCity}, {createdTrip.departureCountry} →{" "}
            {createdTrip.arrivalCity}, {createdTrip.arrivalCountry}
          </span>
        </div>
        <h2 className="mt-4 text-xl font-semibold text-ink">
          Your trip has been received
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          We’ll review your flight and message you privately if someone has an
          item that fits your route. We’ll tell you what the item is before you
          decide.
        </p>
        <div className="mt-6">
          <Link
            href={backHref}
            className={buttonClass({ variant: "primary", size: "md" })}
          >
            {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
      {/* Step indicator in logical traveler order */}
      <nav aria-label="Trip form steps" className="mb-8">
        <ol className="grid grid-cols-3 gap-2 border-b border-border pb-4 text-xs sm:text-sm">
          {[
            { num: 1, title: "Flight & route" },
            { num: 2, title: "Receiving & deadline" },
            { num: 3, title: "Kilos, rate & review" },
          ].map((item) => {
            const active = step === item.num;
            const done = step > item.num;
            return (
              <li
                key={item.num}
                aria-current={active ? "step" : undefined}
                className={`flex min-w-0 items-center gap-2 ${
                  active
                    ? "font-semibold text-accent"
                    : done
                      ? "font-medium text-ink"
                      : "text-ink-subtle"
                }`}
              >
                <span
                  className={`tabular-nums inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${
                    active
                      ? "border-accent bg-accent text-white"
                      : done
                        ? "border-navy bg-navy text-white"
                        : "border-border-strong bg-canvas text-ink-muted"
                  }`}
                >
                  {item.num}
                </span>
                <span className="truncate">{item.title}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      {travelerSelector}

      {noRoutesAvailable ? (
        <AlertBanner tone="warning" className="mb-5">
          No international routes are available yet.
        </AlertBanner>
      ) : null}

      {serverError ? (
        <AlertBanner tone="error" className="mb-5">
          {serverError}
        </AlertBanner>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Flight and route */}
        {step === 1 ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-ink">
                1. Flight and route
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Enter your departure and arrival route using local calendar
                dates. Keep both flight numbers separate, even if they are the
                same flight.
              </p>
            </div>

            <div className="space-y-4">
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
                options={departureCountryOptions}
                disabledCountry={noRoutesAvailable}
                emptyOptionLabel={
                  noRoutesAvailable
                    ? "No international routes are available yet"
                    : "Select departure country…"
                }
                countryError={errors.departureCountry}
                cityError={errors.departureCity}
                cityPlaceholder="e.g., Guangzhou or Paris"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="dep-date"
                    className="block text-sm font-medium text-ink"
                  >
                    Departure flight date (local)
                  </label>
                  <input
                    id="dep-date"
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    required
                    aria-invalid={Boolean(errors.departureDate)}
                    className={`mt-1.5 ${fieldClass({ hasError: Boolean(errors.departureDate), tabular: true })}`}
                  />
                  <FieldError message={errors.departureDate} />
                </div>

                <div>
                  <label
                    htmlFor="dep-flight"
                    className="block text-sm font-medium text-ink"
                  >
                    Departure flight number
                  </label>
                  <input
                    id="dep-flight"
                    type="text"
                    value={departureFlightNumber}
                    onChange={(e) => setDepartureFlightNumber(e.target.value)}
                    placeholder="e.g., CZ348 or AT230"
                    required
                    aria-invalid={Boolean(errors.departureFlightNumber)}
                    className={`mt-1.5 uppercase placeholder:normal-case ${fieldClass({ hasError: Boolean(errors.departureFlightNumber), tabular: true })}`}
                  />
                  <FieldError message={errors.departureFlightNumber} />
                </div>
              </div>
            </div>

            <div className="space-y-4 border-t border-border pt-5">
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
                  (departureCountry !== "" &&
                    departureCountry !== homeCountry.code)
                }
                emptyOptionLabel={
                  departureCountry === homeCountry.code
                    ? "Select enabled partner country…"
                    : "Select departure country first"
                }
                helperText={
                  departureCountry && departureCountry !== homeCountry.code
                    ? "Trips from partner countries must arrive in China (CN)."
                    : undefined
                }
                countryError={errors.arrivalCountry}
                cityError={errors.arrivalCity}
                cityPlaceholder="e.g., Shanghai or Paris"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="arr-date"
                    className="block text-sm font-medium text-ink"
                  >
                    Arrival flight date (local)
                  </label>
                  <input
                    id="arr-date"
                    type="date"
                    value={arrivalDate}
                    min={departureDate || undefined}
                    onChange={(e) => setArrivalDate(e.target.value)}
                    required
                    aria-invalid={Boolean(errors.arrivalDate)}
                    className={`mt-1.5 ${fieldClass({ hasError: Boolean(errors.arrivalDate), tabular: true })}`}
                  />
                  <FieldError message={errors.arrivalDate} />
                </div>

                <div>
                  <label
                    htmlFor="arr-flight"
                    className="block text-sm font-medium text-ink"
                  >
                    Arrival flight number
                  </label>
                  <input
                    id="arr-flight"
                    type="text"
                    value={arrivalFlightNumber}
                    onChange={(e) => setArrivalFlightNumber(e.target.value)}
                    placeholder="e.g., CZ348 or AF116"
                    required
                    aria-invalid={Boolean(errors.arrivalFlightNumber)}
                    className={`mt-1.5 uppercase placeholder:normal-case ${fieldClass({ hasError: Boolean(errors.arrivalFlightNumber), tabular: true })}`}
                  />
                  <FieldError message={errors.arrivalFlightNumber} />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={noRoutesAvailable}
                onClick={() => {
                  if (validateStep1()) setStep(2);
                }}
                className={buttonClass({ variant: "navy", size: "md" })}
              >
                Next: Receiving address &amp; deadline
              </button>
            </div>
          </div>
        ) : null}

        {/* Step 2: Receiving address and deadline */}
        {step === 2 ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-ink">
                2. Receiving address and deadline
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Where can items be delivered to you before departure, and what
                is the last day you can receive them?
              </p>
            </div>

            <div className="rounded-lg border border-border bg-canvas px-4 py-3 text-xs text-ink-muted">
              <span className="font-semibold text-ink">Departure flight:</span>{" "}
              {departureCity},{" "}
              {resolveCountryDisplayName(
                departureCountry,
                homeCountry,
                partnerCountries
              )}{" "}
              on{" "}
              <span className="tabular-nums font-semibold text-ink">
                {departureDate}
              </span>{" "}
              ({departureFlightNumber.toUpperCase()})
            </div>

            <div>
              <label
                htmlFor="receiving-address"
                className="block text-sm font-medium text-ink"
              >
                Receiving address before your flight
              </label>
              <textarea
                id="receiving-address"
                rows={3}
                value={receivingAddress}
                onChange={(e) => setReceivingAddress(e.target.value)}
                placeholder="Street address, building, apartment or hotel, district, and postal code"
                required
                aria-invalid={Boolean(errors.receivingAddress)}
                className={`mt-1.5 ${fieldClass({ hasError: Boolean(errors.receivingAddress) })}`}
              />
              <FieldError message={errors.receivingAddress} />
            </div>

            <div className="max-w-xs">
              <label
                htmlFor="receiving-cutoff"
                className="block text-sm font-medium text-ink"
              >
                Last day you can receive items
              </label>
              <input
                id="receiving-cutoff"
                type="date"
                value={receivingCutoffDate}
                max={departureDate || undefined}
                onChange={(e) => setReceivingCutoffDate(e.target.value)}
                required
                aria-invalid={Boolean(errors.receivingCutoffDate)}
                className={`mt-1.5 ${fieldClass({ hasError: Boolean(errors.receivingCutoffDate), tabular: true })}`}
              />
              <p className="mt-1.5 text-xs text-ink-subtle">
                Separate from your departure flight date (
                <span className="tabular-nums">{departureDate}</span>). Must be
                on or before departure.
              </p>
              <FieldError message={errors.receivingCutoffDate} />
            </div>

            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  setStep(1);
                }}
                className={buttonClass({ variant: "secondary", size: "md" })}
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (validateStep2()) setStep(3);
                }}
                className={buttonClass({ variant: "navy", size: "md" })}
              >
                Next: Kilos, rate &amp; conditions
              </button>
            </div>
          </div>
        ) : null}

        {/* Step 3: Available kilos, price per kilo (RMB/kg), item conditions & final review */}
        {step === 3 ? (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-ink">
                3. Available kilos, price per kilo, and item conditions
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Tell us how many kilos you can spare, your per-kilo rate in RMB,
                and any limits on what you’ll carry.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="capacity-kg"
                  className="block text-sm font-medium text-ink"
                >
                  Available kilos
                </label>
                <div
                  className={`mt-1.5 flex overflow-hidden rounded-md border focus-within:border-focus focus-within:ring-1 focus-within:ring-focus ${
                    errors.totalCapacityKg
                      ? "border-danger-text"
                      : "border-border-strong"
                  }`}
                >
                  <input
                    id="capacity-kg"
                    type="number"
                    step="0.01"
                    min="0.1"
                    value={totalCapacityKg}
                    onChange={(e) => setTotalCapacityKg(e.target.value)}
                    placeholder="20"
                    required
                    aria-invalid={Boolean(errors.totalCapacityKg)}
                    className="tabular-nums min-h-[44px] block w-full min-w-0 bg-surface px-3 py-2 text-sm text-ink placeholder:text-[#7D8C95] focus:outline-none"
                  />
                  <span className="inline-flex shrink-0 items-center border-l border-border-strong bg-canvas px-3 text-sm font-semibold text-ink-muted">
                    kg
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-subtle">
                  Total spare suitcase space you can offer on this trip.
                </p>
                <FieldError message={errors.totalCapacityKg} />
              </div>

              <div>
                <label
                  htmlFor="price-rmb"
                  className="block text-sm font-medium text-ink"
                >
                  Price in RMB per kilo
                </label>
                <div
                  className={`mt-1.5 flex overflow-hidden rounded-md border focus-within:border-focus focus-within:ring-1 focus-within:ring-focus ${
                    errors.pricePerKgRmb
                      ? "border-danger-text"
                      : "border-border-strong"
                  }`}
                >
                  <input
                    id="price-rmb"
                    type="number"
                    step="0.01"
                    min="0.1"
                    value={pricePerKgRmb}
                    onChange={(e) => setPricePerKgRmb(e.target.value)}
                    placeholder="80"
                    required
                    aria-invalid={Boolean(errors.pricePerKgRmb)}
                    className="tabular-nums min-h-[44px] block w-full min-w-0 bg-surface px-3 py-2 text-sm text-ink placeholder:text-[#7D8C95] focus:outline-none"
                  />
                  <span className="inline-flex shrink-0 items-center border-l border-border-strong bg-canvas px-3 text-sm font-semibold text-ink-muted">
                    RMB/kg
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-subtle">
                  Your rate for each kilo carried — not a total shipment price.
                </p>
                <FieldError message={errors.pricePerKgRmb} />
              </div>
            </div>

            <div>
              <label
                htmlFor="trip-requirements"
                className="block text-sm font-medium text-ink"
              >
                Item conditions and limits
              </label>
              <textarea
                id="trip-requirements"
                rows={3}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="e.g., Maximum 3 phones, No cosmetics, No liquids or batteries"
                aria-invalid={Boolean(errors.requirements)}
                className={`mt-1.5 ${fieldClass({ hasError: Boolean(errors.requirements) })}`}
              />
              <p className="mt-1 text-xs text-ink-subtle">
                Examples: &ldquo;Maximum 3 phones&rdquo; or &ldquo;No
                cosmetics&rdquo;. We’ll still tell you what each item is before
                you decide.
              </p>
              <FieldError message={errors.requirements} />
            </div>

            {/* Final review */}
            <div className="rounded-lg border border-border bg-canvas p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Final review
              </h3>
              <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-ink-subtle">Route</dt>
                  <dd className="font-medium text-ink">
                    {departureCity},{" "}
                    {resolveCountryDisplayName(
                      departureCountry,
                      homeCountry,
                      partnerCountries
                    )}{" "}
                    → {arrivalCity},{" "}
                    {resolveCountryDisplayName(
                      arrivalCountry,
                      homeCountry,
                      partnerCountries
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-subtle">
                    Departure &amp; arrival flights
                  </dt>
                  <dd className="tabular-nums font-medium text-ink">
                    {departureDate} ({departureFlightNumber.toUpperCase()}) →{" "}
                    {arrivalDate} ({arrivalFlightNumber.toUpperCase()})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-subtle">
                    Last day you can receive items
                  </dt>
                  <dd className="tabular-nums font-medium text-ink">
                    {receivingCutoffDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-subtle">
                    Available kilos &amp; per-kilo rate
                  </dt>
                  <dd className="tabular-nums font-medium text-ink">
                    {totalCapacityKg
                      ? `${formatDecimalDisplay(totalCapacityKg)} kg`
                      : "—"}{" "}
                    at{" "}
                    {pricePerKgRmb
                      ? `${formatRmb(pricePerKgRmb)}/kg (per kilo)`
                      : "—"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-ink-subtle">Receiving address</dt>
                  <dd className="font-medium text-ink">{receivingAddress}</dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  setStep(2);
                }}
                className={buttonClass({ variant: "secondary", size: "md" })}
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting || noRoutesAvailable}
                className={buttonClass({ variant: "primary", size: "md" })}
              >
                {submitting ? "Submitting trip…" : "Submit trip"}
              </button>
            </div>
          </div>
        ) : null}
      </form>
    </div>
  );
}
