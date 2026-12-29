"use client";

import { ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  COUNTRY_CALLING_CODES,
  type CallingCodeOption,
} from "@/lib/constants/locations";
import {
  DEFAULT_LOCALE,
  localizeCountryName,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export function filterCallingCodeOptions(
  query: string,
  options: CallingCodeOption[] = COUNTRY_CALLING_CODES,
  locale: Locale = DEFAULT_LOCALE
): CallingCodeOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  return options.filter((opt) => {
    const localized = localizeCountryName(opt.countryCode, opt.country, locale);
    return (
      localized.toLowerCase().includes(q) ||
      opt.country.toLowerCase().includes(q) ||
      opt.code.toLowerCase().includes(q) ||
      opt.countryCode.toLowerCase() === q ||
      opt.searchLabel.toLowerCase().includes(q)
    );
  });
}

export function CallingCodePicker({
  id,
  label,
  value,
  onChange,
  disabled = false,
  required = false,
  ariaInvalid = false,
  locale = DEFAULT_LOCALE,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (nextCode: string) => void;
  disabled?: boolean;
  required?: boolean;
  ariaInvalid?: boolean;
  locale?: Locale;
}) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const triggerInputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const t = getMessages(locale).callingCodePicker;

  const localizedOptions = useMemo(() => {
    return COUNTRY_CALLING_CODES.map((opt) => ({
      ...opt,
      displayCountry: localizeCountryName(opt.countryCode, opt.country, locale),
    })).sort((a, b) =>
      a.displayCountry.localeCompare(
        b.displayCountry,
        locale === "fr" ? "fr" : "en"
      )
    );
  }, [locale]);

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return localizedOptions;
    return localizedOptions.filter(
      (opt) =>
        opt.displayCountry.toLowerCase().includes(q) ||
        opt.country.toLowerCase().includes(q) ||
        opt.code.toLowerCase().includes(q) ||
        opt.countryCode.toLowerCase() === q ||
        opt.searchLabel.toLowerCase().includes(q)
    );
  }, [searchQuery, localizedOptions]);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(e: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setSearchQuery("");
      }
    }

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setSearchQuery("");
        triggerInputRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function handleDirectInputChange(raw: string) {
    const trimmed = raw.trim();
    if (/^[+\d]*$/.test(trimmed)) {
      onChange(trimmed);
      setSearchQuery(trimmed);
      return;
    }
    setSearchQuery(raw);
    setOpen(true);
  }

  function handleSelectOption(opt: CallingCodeOption) {
    onChange(opt.code);
    setSearchQuery("");
    setOpen(false);
    triggerInputRef.current?.focus();
  }

  return (
    <div ref={containerRef} className="relative w-28 shrink-0 sm:w-32">
      <div className="flex overflow-hidden rounded-md border border-[#D4CEC2] bg-white focus-within:border-[#142D3B] focus-within:ring-1 focus-within:ring-[#142D3B]">
        <input
          ref={triggerInputRef}
          id={id}
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-invalid={ariaInvalid}
          value={value}
          onChange={(e) => handleDirectInputChange(e.target.value)}
          disabled={disabled}
          required={required}
          placeholder={t.codePlaceholder}
          className="tabular-nums min-h-[44px] w-full min-w-0 bg-transparent px-2.5 py-2 text-sm text-[#142D3B] placeholder:text-[#7D8C95] focus:outline-none disabled:bg-[#F3F0EA] disabled:text-[#546A76]"
        />
        <button
          type="button"
          disabled={disabled}
          aria-label={`${t.browseAriaPrefix} ${label}`}
          aria-expanded={open}
          aria-controls={listboxId}
          onClick={() => {
            setOpen((prev) => {
              const next = !prev;
              if (next) {
                setSearchQuery("");
                requestAnimationFrame(() => searchInputRef.current?.focus());
              }
              return next;
            });
          }}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center border-l border-[#E2DDD2] px-2 text-[#4B616E] hover:bg-[#F8F6F1] hover:text-[#142D3B] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#142D3B] disabled:opacity-50"
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {open ? (
        <div className="absolute left-0 z-30 mt-1.5 w-72 max-w-[calc(100vw-3rem)] rounded-lg border border-[#D4CEC2] bg-white shadow-lg">
          <div className="border-b border-[#E2DDD2] p-2">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#5A6E7A]"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={`${t.searchAriaPrefix} ${label}`}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-md border border-[#D4CEC2] bg-[#F8F6F1] py-1.5 pl-8 pr-2.5 text-sm text-[#142D3B] placeholder:text-[#7D8C95] focus:border-[#142D3B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <ul
            id={listboxId}
            role="listbox"
            aria-label={`${t.listboxAriaPrefix} ${label}`}
            className="max-h-56 overflow-y-auto py-1 text-sm"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2.5 text-xs text-[#5A6E7A]">
                {t.noMatches}
              </li>
            ) : (
              filteredOptions.map((opt) => {
                const selected = value === opt.code;
                return (
                  <li key={`${opt.countryCode}-${opt.code}`}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => handleSelectOption(opt)}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-[#F8F6F1] focus-visible:bg-[#F8F6F1] focus-visible:outline-none ${
                        selected
                          ? "bg-[#FDF7F5] font-semibold text-[#AC402A]"
                          : "text-[#142D3B]"
                      }`}
                    >
                      <span className="truncate">{opt.displayCountry}</span>
                      <span className="tabular-nums shrink-0 font-mono text-xs text-[#4B616E]">
                        {opt.code}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
