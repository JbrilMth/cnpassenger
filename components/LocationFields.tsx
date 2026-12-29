"use client";

import { useId } from "react";
import { COUNTRIES } from "@/lib/constants/locations";

interface CountryCityFieldsProps {
  countryLabel: string;
  cityLabel: string;
  countryValue: string;
  cityValue: string;
  onCountryChange: (val: string) => void;
  onCityChange: (val: string) => void;
  countryError?: string;
  cityError?: string;
  countryPlaceholder?: string;
  cityPlaceholder?: string;
}

export function CountryCityFields({
  countryLabel,
  cityLabel,
  countryValue,
  cityValue,
  onCountryChange,
  onCityChange,
  countryError,
  cityError,
  countryPlaceholder = "e.g., China or France",
  cityPlaceholder = "e.g., Shanghai or Paris",
}: CountryCityFieldsProps) {
  const countryListId = useId();
  const cityListId = useId();
  const countryId = useId();
  const cityId = useId();

  const matchedCountry = COUNTRIES.find(
    (c) => c.name.toLowerCase() === countryValue.trim().toLowerCase()
  );

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label
          htmlFor={countryId}
          className="block text-sm font-medium text-[#142D3B]"
        >
          {countryLabel}
        </label>
        <input
          id={countryId}
          type="text"
          list={countryListId}
          value={countryValue}
          onChange={(e) => onCountryChange(e.target.value)}
          placeholder={countryPlaceholder}
          required
          aria-invalid={Boolean(countryError)}
          className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B] placeholder:text-[#7D8C95] focus:border-[#142D3B] focus:outline-none focus:ring-1 focus:ring-[#142D3B]"
        />
        <datalist id={countryListId}>
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.name} />
          ))}
        </datalist>
        {countryError ? (
          <p className="mt-1 text-xs text-[#991B1B]">{countryError}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={cityId}
          className="block text-sm font-medium text-[#142D3B]"
        >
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
          className="mt-1.5 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B] placeholder:text-[#7D8C95] focus:border-[#142D3B] focus:outline-none focus:ring-1 focus:ring-[#142D3B]"
        />
        <datalist id={cityListId}>
          {(matchedCountry?.popularCities ?? []).map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
        {cityError ? (
          <p className="mt-1 text-xs text-[#991B1B]">{cityError}</p>
        ) : null}
      </div>
    </div>
  );
}
