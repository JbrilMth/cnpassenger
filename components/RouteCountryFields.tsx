"use client";

import { useId } from "react";
import { fieldClass, FieldError } from "@/components/ui/primitives";
import { COUNTRIES } from "@/lib/constants/locations";
import {
  computeArrivalOnDepartureChange,
  getArrivalCountryOptions,
  HOME_COUNTRY,
  isValidRoutePair,
  type RouteCountryOption,
} from "@/lib/domain/route-helpers";

export {
  computeArrivalOnDepartureChange,
  getArrivalCountryOptions,
  HOME_COUNTRY,
  isValidRoutePair,
  type RouteCountryOption,
};

export function resolveCountryDisplayName(
  codeOrName: string,
  home: RouteCountryOption,
  partners: RouteCountryOption[]
): string {
  if (!codeOrName) return "";
  if (codeOrName === home.code) return home.name;
  const found = partners.find((p) => p.code === codeOrName);
  return found ? found.name : codeOrName;
}

function getPopularCitiesForCountry(countryNameOrCode: string): string[] {
  const norm = countryNameOrCode.trim().toLowerCase();
  const match = COUNTRIES.find(
    (c) => c.code.toLowerCase() === norm || c.name.toLowerCase() === norm
  );
  return match?.popularCities ?? [];
}

export function RouteEndpointFields({
  countryLabel,
  cityLabel,
  countryValue,
  cityValue,
  onCountryChange,
  onCityChange,
  options,
  disabledCountry = false,
  emptyOptionLabel = "Select a country…",
  countryError,
  cityError,
  cityPlaceholder = "e.g., Shanghai or Paris",
  helperText,
}: {
  countryLabel: string;
  cityLabel: string;
  countryValue: string;
  cityValue: string;
  onCountryChange: (code: string) => void;
  onCityChange: (city: string) => void;
  options: RouteCountryOption[];
  disabledCountry?: boolean;
  emptyOptionLabel?: string;
  countryError?: string;
  cityError?: string;
  cityPlaceholder?: string;
  helperText?: string;
}) {
  const countryId = useId();
  const cityId = useId();
  const cityListId = useId();

  const popularCities = getPopularCitiesForCountry(countryValue);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="min-w-0">
        <label
          htmlFor={countryId}
          className="block text-sm font-medium text-ink"
        >
          {countryLabel}
        </label>
        <select
          id={countryId}
          value={countryValue}
          onChange={(e) => onCountryChange(e.target.value)}
          disabled={disabledCountry || options.length === 0}
          required
          aria-invalid={Boolean(countryError)}
          className={`mt-1.5 ${fieldClass({ hasError: Boolean(countryError) })}`}
        >
          {options.length === 0 ? (
            <option value="">{emptyOptionLabel}</option>
          ) : options.length === 1 && disabledCountry ? null : (
            <option value="">{emptyOptionLabel}</option>
          )}
          {options.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.name} ({opt.code})
            </option>
          ))}
        </select>
        {helperText ? (
          <p className="mt-1 text-xs text-ink-subtle">{helperText}</p>
        ) : null}
        <FieldError message={countryError} />
      </div>

      <div className="min-w-0">
        <label htmlFor={cityId} className="block text-sm font-medium text-ink">
          {cityLabel}
        </label>
        <input
          id={cityId}
          type="text"
          list={cityListId}
          value={cityValue}
          onChange={(e) => onCityChange(e.target.value)}
          placeholder={cityPlaceholder}
          required
          aria-invalid={Boolean(cityError)}
          className={`mt-1.5 ${fieldClass({ hasError: Boolean(cityError) })}`}
        />
        <datalist id={cityListId}>
          {popularCities.map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
        <FieldError message={cityError} />
      </div>
    </div>
  );
}
