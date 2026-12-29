"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { Country } from "@/db/schema";
import { ISO_COUNTRIES } from "@/lib/constants/iso-countries";

export function AdminCountriesClient({
  initialCountries,
}: {
  initialCountries: Country[];
}) {
  const router = useRouter();
  const [countriesList, setCountriesList] = useState(initialCountries);
  const [search, setSearch] = useState("");
  const [selectedCode, setSelectedCode] = useState("");
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [confirmDisableCountry, setConfirmDisableCountry] =
    useState<Country | null>(null);
  const [adding, setAdding] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const existingCodes = useMemo(
    () => new Set(countriesList.map((c) => c.code)),
    [countriesList]
  );

  const availableOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ISO_COUNTRIES.filter((c) => {
      if (existingCodes.has(c.code)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
      );
    });
  }, [existingCodes, search]);

  async function refreshCountries() {
    const res = await fetch("/api/admin/countries", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setCountriesList(data.countries);
    }
    router.refresh();
  }

  async function handleAddCountry(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);

    const targetCode = selectedCode || availableOptions[0]?.code || "";
    if (!targetCode) {
      setBanner({
        type: "error",
        text: "Select a country from the list before adding.",
      });
      return;
    }

    setAdding(true);
    try {
      const res = await fetch("/api/admin/countries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: targetCode, enabled: true }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Could not add country.",
        });
        return;
      }
      setSearch("");
      setSelectedCode("");
      await refreshCountries();
      setConfirmDisableCountry(null);
      setBanner({
        type: "success",
        text: `${body.country.name} (${body.country.code}) added and enabled for routes to and from China.`,
      });
    } catch {
      setBanner({
        type: "error",
        text: "Network error while adding country.",
      });
    } finally {
      setAdding(false);
    }
  }

  async function handleToggleEnabled(country: Country) {
    setBusyCode(country.code);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/countries/${country.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !country.enabled }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Could not update country.",
        });
        return;
      }
      await refreshCountries();
      setConfirmDisableCountry(null);
      setBanner({
        type: "success",
        text: body.country.enabled
          ? `${body.country.name} (${body.country.code}) enabled for new routes.`
          : `${body.country.name} (${body.country.code}) disabled. Existing records remain readable.`,
      });
    } catch {
      setBanner({
        type: "error",
        text: "Network error while updating country.",
      });
    } finally {
      setBusyCode(null);
    }
  }

  const homeCountry = countriesList.find((c) => c.isHome || c.code === "CN");
  const partnerCountries = countriesList.filter(
    (c) => !c.isHome && c.code !== "CN"
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#142D3B]">
          Countries
        </h1>
        <p className="mt-1 text-sm text-[#4B616E]">
          China (CN) is the permanent home country. Every trip and delivery
          request must connect China with an enabled partner country.
        </p>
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

      {/* Home country card */}
      <section className="rounded-lg border border-border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#AC402A]">
              Permanent home country
            </p>
            <h2 className="mt-1 text-base font-semibold text-[#142D3B]">
              {homeCountry?.name ?? "China"}{" "}
              <span className="font-mono text-sm text-[#4B616E]">
                ({homeCountry?.code ?? "CN"})
              </span>
            </h2>
          </div>
          <span className="rounded-md border border-[#6EE7B7] bg-[#ECFDF5] px-2.5 py-1 text-xs font-medium text-[#065F46]">
            Always active
          </span>
        </div>
      </section>

      {/* Add partner country */}
      <section className="rounded-lg border border-border bg-white p-5">
        <h2 className="text-base font-semibold text-[#142D3B]">
          Add partner country
        </h2>
        <p className="mt-1 text-xs text-[#4B616E]">
          Search official countries by name or 2-letter ISO code. Adding a
          country makes it available for routes to and from China.
        </p>

        <form onSubmit={handleAddCountry} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label
                htmlFor="country-search"
                className="block text-xs font-medium text-[#142D3B]"
              >
                Search official countries
              </label>
              <input
                id="country-search"
                type="search"
                value={search}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearch(val);
                  const q = val.trim().toLowerCase();
                  const firstMatch = ISO_COUNTRIES.find(
                    (c) =>
                      !existingCodes.has(c.code) &&
                      (c.name.toLowerCase().includes(q) ||
                        c.code.toLowerCase().includes(q))
                  );
                  setSelectedCode(firstMatch?.code ?? "");
                }}
                placeholder="Type country name or code (e.g., France or FR)"
                className="mt-1 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B] placeholder:text-[#7D8C95]"
              />
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="country-select"
                className="block text-xs font-medium text-[#142D3B]"
              >
                Select country & code
              </label>
              <select
                id="country-select"
                value={selectedCode}
                onChange={(e) => setSelectedCode(e.target.value)}
                className="mt-1 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
              >
                <option value="">
                  {availableOptions.length === 0
                    ? "No matching countries left"
                    : `Select from ${availableOptions.length} country(ies)…`}
                </option>
                {availableOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end sm:col-span-2">
              <button
                type="submit"
                disabled={adding || (!selectedCode && !search.trim())}
                className="w-full rounded-md bg-[#AC402A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#913421] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {adding ? "Adding…" : "Add country"}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Partner countries list */}
      <section className="rounded-lg border border-border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
          <div>
            <h2 className="text-base font-semibold text-[#142D3B]">
              Partner countries ({partnerCountries.length})
            </h2>
            <p className="text-xs text-[#4B616E]">
              Disabling a country removes it from new application forms while
              preserving all existing records.
            </p>
          </div>
        </div>

        {confirmDisableCountry ? (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-xs text-danger-text"
          >
            <p className="font-medium">
              Disable{" "}
              <strong>
                {confirmDisableCountry.name} ({confirmDisableCountry.code})
              </strong>{" "}
              for new routes? Existing trips and delivery requests will remain
              readable.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyCode === confirmDisableCountry.code}
                onClick={() => handleToggleEnabled(confirmDisableCountry)}
                className="cursor-pointer rounded-md bg-danger-text px-3 py-1.5 font-semibold text-white hover:bg-[#7F1616] disabled:opacity-60"
              >
                {busyCode === confirmDisableCountry.code
                  ? "Disabling…"
                  : `Confirm disable ${confirmDisableCountry.code}`}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDisableCountry(null)}
                className="cursor-pointer rounded-md border border-danger-border bg-surface px-3 py-1.5 font-medium text-danger-text"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}

        {partnerCountries.length === 0 ? (
          <p className="py-6 text-sm text-[#4B616E]">
            No partner countries added yet. Add your first partner country above
            to open international routes to and from China.
          </p>
        ) : (
          <div className="divide-y divide-[#E2DDD2]">
            {partnerCountries.map((country) => (
              <div
                key={country.code}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <span className="tabular-nums rounded border border-[#D4CEC2] bg-[#F8F6F1] px-2 py-0.5 font-mono text-xs font-semibold text-[#142D3B]">
                    {country.code}
                  </span>
                  <span className="text-sm font-medium text-[#142D3B]">
                    {country.name}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                      country.enabled
                        ? "border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]"
                        : "border-[#D4CEC2] bg-[#F4F2ED] text-[#5C6B73]"
                    }`}
                  >
                    {country.enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={busyCode === country.code}
                  onClick={() => {
                    if (country.enabled) {
                      setConfirmDisableCountry(country);
                    } else {
                      handleToggleEnabled(country);
                    }
                  }}
                  className="cursor-pointer rounded-md border border-border-strong bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle disabled:opacity-60"
                >
                  {busyCode === country.code
                    ? "Updating…"
                    : country.enabled
                      ? "Disable"
                      : "Enable"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
