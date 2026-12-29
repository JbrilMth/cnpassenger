"use client";

import Link from "next/link";
import { useState } from "react";
import {
  computeArrivalOnDepartureChange,
  getArrivalCountryOptions,
  HOME_COUNTRY,
  RouteEndpointFields,
  type RouteCountryOption,
} from "@/components/RouteCountryFields";
import {
  AlertBanner,
  buttonClass,
  fieldClass,
  FieldError,
} from "@/components/ui/primitives";
import { createIdempotencyKey, formatDecimalDisplay } from "@/lib/domain/format";
import { requestCreateSchema } from "@/lib/validation/schemas";

interface CreatedRequestSummary {
  id: string;
  referenceCode: string;
  pickupCity: string;
  pickupCountry: string;
  destinationCity: string;
  destinationCountry: string;
  requestedWeightKg: string;
}

export function CustomerApplicationForm({
  homeCountry = HOME_COUNTRY,
  partnerCountries = [],
  initialPickupCountry = "",
  initialDestinationCountry = "",
  initialRouteWarning = null,
  submitUrl = "/api/customer/requests",
  backHref = "/customer",
  backLabel = "View my requests",
  customerSelector,
}: {
  homeCountry?: RouteCountryOption;
  partnerCountries?: RouteCountryOption[];
  initialPickupCountry?: string;
  initialDestinationCountry?: string;
  initialRouteWarning?: string | null;
  submitUrl?: string;
  backHref?: string;
  backLabel?: string;
  customerSelector?: React.ReactNode;
}) {
  const noRoutesAvailable = partnerCountries.length === 0;
  const pickupCountryOptions = noRoutesAvailable
    ? []
    : [homeCountry, ...partnerCountries];
  const [idempotencyKey] = useState(() => createIdempotencyKey());

  const [pickupCountry, setPickupCountry] = useState(initialPickupCountry);
  const [pickupCity, setPickupCity] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");

  const [destinationCountry, setDestinationCountry] = useState(
    initialDestinationCountry
  );
  const [destinationCity, setDestinationCity] = useState("");
  const [destinationAddress, setDestinationAddress] = useState("");

  const [goodsDescription, setGoodsDescription] = useState("");
  const [requestedWeightKg, setRequestedWeightKg] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(
    initialRouteWarning
  );
  const [submitting, setSubmitting] = useState(false);
  const [createdRequest, setCreatedRequest] =
    useState<CreatedRequestSummary | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    setErrors({});

    const payload = {
      pickupCountry,
      pickupCity,
      pickupAddress,
      destinationCountry,
      destinationCity,
      destinationAddress,
      goodsDescription,
      requestedWeightKg,
      idempotencyKey,
    };

    const parsed = requestCreateSchema.safeParse(payload);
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
        const message =
          body?.code === "INVALID_ROUTE" &&
          typeof body?.error === "string" &&
          (body.error.includes("disabled") ||
            body.error.includes("No international routes"))
            ? "This route is no longer available. Please choose another."
            : body?.error || "Could not submit your request.";
        setServerError(message);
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

      setCreatedRequest(body.request);
    } catch {
      setServerError(
        "Network error while saving your request. Your values have been kept—please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (createdRequest) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Request submitted
        </p>
        <div className="mt-3 flex flex-wrap items-baseline gap-3">
          <span className="tabular-nums rounded-md border border-ink/20 bg-canvas px-3 py-1 font-mono text-xl font-semibold text-ink">
            {createdRequest.referenceCode}
          </span>
          <span className="text-sm text-ink-muted">
            {createdRequest.pickupCity}, {createdRequest.pickupCountry} →{" "}
            {createdRequest.destinationCity},{" "}
            {createdRequest.destinationCountry} (
            {formatDecimalDisplay(createdRequest.requestedWeightKg)} kg)
          </span>
        </div>
        <h2 className="mt-4 text-xl font-semibold text-ink">
          Your delivery request has been received
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          The CNPassengers team will look for a suitable traveler along your
          route and reach out privately via phone, WhatsApp, or WeChat with the
          price before you decide.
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
    <form
      onSubmit={handleSubmit}
      className="space-y-8 rounded-xl border border-border bg-surface p-6 sm:p-8"
    >
      {customerSelector}

      {noRoutesAvailable ? (
        <AlertBanner tone="warning">
          No international routes are available yet.
        </AlertBanner>
      ) : null}

      {serverError ? <AlertBanner tone="error">{serverError}</AlertBanner> : null}

      {/* Group 1: Pickup */}
      <fieldset className="space-y-4">
        <legend className="text-base font-semibold text-ink">Pickup</legend>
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
          options={pickupCountryOptions}
          disabledCountry={noRoutesAvailable}
          emptyOptionLabel={
            noRoutesAvailable
              ? "No international routes are available yet"
              : "Select pickup country…"
          }
          countryError={errors.pickupCountry}
          cityError={errors.pickupCity}
          cityPlaceholder="e.g., Yiwu or London"
        />
        <div>
          <label
            htmlFor="pickup-address"
            className="block text-sm font-medium text-ink"
          >
            Pickup address
          </label>
          <textarea
            id="pickup-address"
            rows={2}
            value={pickupAddress}
            onChange={(e) => setPickupAddress(e.target.value)}
            placeholder="Full address where the item is available (yours or a seller holding it)"
            required
            aria-invalid={Boolean(errors.pickupAddress)}
            className={`mt-1.5 ${fieldClass({ hasError: Boolean(errors.pickupAddress) })}`}
          />
          <p className="mt-1 text-xs text-ink-subtle">
            This may be your own address or the address of a supplier or seller
            holding the item.
          </p>
          <FieldError message={errors.pickupAddress} />
        </div>
      </fieldset>

      {/* Group 2: Destination */}
      <fieldset className="space-y-4 border-t border-border pt-6">
        <legend className="text-base font-semibold text-ink">Destination</legend>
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
          helperText={
            pickupCountry && pickupCountry !== homeCountry.code
              ? "Deliveries from partner countries must go to China (CN)."
              : undefined
          }
          countryError={errors.destinationCountry}
          cityError={errors.destinationCity}
          cityPlaceholder="e.g., Paris or Shanghai"
        />
        <div>
          <label
            htmlFor="destination-address"
            className="block text-sm font-medium text-ink"
          >
            Full delivery address
          </label>
          <textarea
            id="destination-address"
            rows={2}
            value={destinationAddress}
            onChange={(e) => setDestinationAddress(e.target.value)}
            placeholder="Recipient street address, building, and district"
            required
            aria-invalid={Boolean(errors.destinationAddress)}
            className={`mt-1.5 ${fieldClass({ hasError: Boolean(errors.destinationAddress) })}`}
          />
          <FieldError message={errors.destinationAddress} />
        </div>
      </fieldset>

      {/* Group 3: Item details */}
      <fieldset className="space-y-4 border-t border-border pt-6">
        <legend className="text-base font-semibold text-ink">
          Item details
        </legend>
        <div>
          <label
            htmlFor="goods-description"
            className="block text-sm font-medium text-ink"
          >
            Item description
          </label>
          <textarea
            id="goods-description"
            rows={3}
            value={goodsDescription}
            onChange={(e) => setGoodsDescription(e.target.value)}
            placeholder="Describe the item clearly (e.g., 2 laptops in original sealed boxes, or winter garments)"
            required
            aria-invalid={Boolean(errors.goodsDescription)}
            className={`mt-1.5 ${fieldClass({ hasError: Boolean(errors.goodsDescription) })}`}
          />
          <FieldError message={errors.goodsDescription} />
        </div>

        <div className="max-w-xs">
          <label
            htmlFor="requested-weight"
            className="block text-sm font-medium text-ink"
          >
            Estimated weight
          </label>
          <div
            className={`mt-1.5 flex overflow-hidden rounded-md border focus-within:border-focus focus-within:ring-1 focus-within:ring-focus ${
              errors.requestedWeightKg
                ? "border-danger-text"
                : "border-border-strong"
            }`}
          >
            <input
              id="requested-weight"
              type="number"
              step="0.01"
              min="0.1"
              value={requestedWeightKg}
              onChange={(e) => setRequestedWeightKg(e.target.value)}
              placeholder="6"
              required
              aria-invalid={Boolean(errors.requestedWeightKg)}
              className="tabular-nums min-h-[44px] block w-full min-w-0 bg-surface px-3 py-2 text-sm text-ink placeholder:text-[#7D8C95] focus:outline-none"
            />
            <span className="inline-flex shrink-0 items-center border-l border-border-strong bg-canvas px-3 text-sm font-semibold text-ink-muted">
              kg
            </span>
          </div>
          <FieldError message={errors.requestedWeightKg} />
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
        <Link
          href={backHref}
          className="text-sm font-medium text-ink-muted hover:text-ink"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting || noRoutesAvailable}
          className={buttonClass({ variant: "primary", size: "md" })}
        >
          {submitting ? "Submitting request…" : "Submit delivery request"}
        </button>
      </div>
    </form>
  );
}
