"use client";

import { ArrowRight, CheckCircle2, Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useAdminHref } from "@/components/AdminBasePathContext";
import { AdminContactMenu } from "@/components/AdminContactMenu";
import { ScrollSaveLink } from "@/components/AdminFilterBar";
import { ExchangeStatusBadge } from "@/components/StatusBadge";
import type {
  Currency,
  CurrencyExchangeRequest,
  CurrencyExchangeStatus,
} from "@/db/schema";
import {
  BASE_CURRENCY_CODE,
  BASE_CURRENCY_SHORT,
  EXCHANGE_STATUSES,
  ISO_CURRENCIES,
} from "@/lib/constants/currencies";
import {
  formatExchangeSideSummary,
  formatWaitingTime,
} from "@/lib/domain/format";

function formatDateTimeShort(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function currencyShort(code: string): string {
  return code === BASE_CURRENCY_CODE ? BASE_CURRENCY_SHORT : code;
}

export function AdminCurrencyExchangeClient({
  initialRequests,
  initialCurrencies,
  initialFilters = { q: "", status: "", direction: "" },
  statusCounts,
  totalFilteredCount,
  returnTo,
  loadError = false,
  adminBasePath,
}: {
  initialRequests: CurrencyExchangeRequest[];
  initialCurrencies: Currency[];
  initialFilters?: { q: string; status: string; direction: string };
  statusCounts?: { New: number; Contacted: number; Completed: number };
  totalFilteredCount?: number;
  returnTo?: string;
  loadError?: boolean;
  adminBasePath?: string;
}) {
  const router = useRouter();
  const adminHref = useAdminHref(adminBasePath);
  const resolvedReturnTo = returnTo ?? adminHref("/currency-exchange");
  const [requestsList, setRequestsList] =
    useState<CurrencyExchangeRequest[]>(initialRequests);
  const [currenciesList, setCurrenciesList] =
    useState<Currency[]>(initialCurrencies);

  // URL-synced filters
  const [searchRef, setSearchRef] = useState(initialFilters.q);
  const [statusFilter, setStatusFilter] = useState(initialFilters.status);
  const [directionFilter, setDirectionFilter] = useState(
    initialFilters.direction
  );

  // UI feedback & loading states
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [busyCurrencyCode, setBusyCurrencyCode] = useState<string | null>(null);
  const [confirmDisableCurrency, setConfirmDisableCurrency] =
    useState<Currency | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [currencyError, setCurrencyError] = useState<string | null>(null);

  // Add currency search
  const [catalogSearch, setCatalogSearch] = useState("");
  const [selectedCatalogCode, setSelectedCatalogCode] = useState("");
  const [addingCurrency, setAddingCurrency] = useState(false);

  const enabledPartnersCount = useMemo(
    () => currenciesList.filter((c) => !c.isBase && c.enabled).length,
    [currenciesList]
  );

  const newCount =
    statusCounts?.New ??
    requestsList.filter((r) => r.status === "New").length;
  const contactedCount =
    statusCounts?.Contacted ??
    requestsList.filter((r) => r.status === "Contacted").length;
  const completedCount =
    statusCounts?.Completed ??
    requestsList.filter((r) => r.status === "Completed").length;

  const sortedCurrencies = useMemo(() => {
    return [...currenciesList].sort((a, b) => {
      if (a.isBase !== b.isBase) return a.isBase ? -1 : 1;
      if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
      return a.code.localeCompare(b.code);
    });
  }, [currenciesList]);

  const existingCodes = useMemo(
    () => new Set(currenciesList.map((c) => c.code)),
    [currenciesList]
  );

  const availableCatalogCurrencies = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return ISO_CURRENCIES.filter((entry) => {
      if (existingCodes.has(entry.code) || entry.code === BASE_CURRENCY_CODE) {
        return false;
      }
      if (!q) return true;
      return (
        entry.code.toLowerCase().includes(q) ||
        entry.name.toLowerCase().includes(q)
      );
    }).slice(0, 40);
  }, [existingCodes, catalogSearch]);

  function applyUrlFilters(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchRef.trim()) params.set("q", searchRef.trim());
    if (statusFilter) params.set("status", statusFilter);
    if (directionFilter) params.set("direction", directionFilter);
    const qs = params.toString();
    const listBase = adminHref("/currency-exchange");
    router.push(qs ? `${listBase}?${qs}` : listBase);
  }

  function clearFilters() {
    setSearchRef("");
    setStatusFilter("");
    setDirectionFilter("");
    router.push(adminHref("/currency-exchange"));
  }

  async function handleMarkContacted(id: string) {
    setBusyRequestId(id);
    setRequestError(null);
    try {
      const res = await fetch(`/api/admin/currency-exchange/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_contacted" }),
      });
      const json = (await res.json()) as {
        request?: CurrencyExchangeRequest;
        error?: string;
      };
      if (!res.ok || !json.request) {
        setRequestError(json.error ?? "Could not update request status.");
        return;
      }
      setRequestsList((prev) =>
        prev.map((item) => (item.id === id ? json.request! : item))
      );
      router.refresh();
    } catch {
      setRequestError("Network error updating exchange request.");
    } finally {
      setBusyRequestId(null);
    }
  }

  async function handleToggleCurrency(currency: Currency) {
    if (currency.isBase) return;
    setBusyCurrencyCode(currency.code);
    setCurrencyError(null);
    try {
      const res = await fetch(`/api/admin/currencies/${currency.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !currency.enabled }),
      });
      const json = (await res.json()) as {
        currency?: Currency;
        error?: string;
      };
      if (!res.ok || !json.currency) {
        setCurrencyError(json.error ?? "Could not update currency.");
        return;
      }
      setCurrenciesList((prev) =>
        prev.map((c) => (c.code === currency.code ? json.currency! : c))
      );
      setConfirmDisableCurrency(null);
      router.refresh();
    } catch {
      setCurrencyError("Network error updating currency.");
    } finally {
      setBusyCurrencyCode(null);
    }
  }

  async function handleAddCurrency(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCatalogCode) return;
    setAddingCurrency(true);
    setCurrencyError(null);
    try {
      const res = await fetch("/api/admin/currencies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: selectedCatalogCode, enabled: true }),
      });
      const json = (await res.json()) as {
        currency?: Currency;
        error?: string;
      };
      if (!res.ok || !json.currency) {
        setCurrencyError(json.error ?? "Could not add currency.");
        return;
      }
      setCurrenciesList((prev) => [...prev, json.currency!]);
      setSelectedCatalogCode("");
      setCatalogSearch("");
      router.refresh();
    } catch {
      setCurrencyError("Network error adding currency.");
    } finally {
      setAddingCurrency(false);
    }
  }

  const hasActiveFilters = Boolean(
    initialFilters.q || initialFilters.status || initialFilters.direction
  );

  return (
    <div className="space-y-6">
      {/* Unified Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#142D3B]">
            Currency exchange
          </h1>
          <p className="mt-1 text-sm text-[#4B616E]">
            Respond to guest quote requests within 5–10 minutes and manage
            supported currencies.
          </p>
        </div>
        <a
          href="#supported-currencies"
          className="rounded-md border border-border-strong bg-white px-3.5 py-2 text-xs font-semibold text-[#142D3B] hover:bg-surface-subtle"
        >
          Supported currencies ({enabledPartnersCount} active)
        </a>
      </div>

      {/* Error banner if server failed to load exchange data */}
      {loadError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
        >
          <span>
            We couldn’t load currency exchange requests right now. Please try
            again.
          </span>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="cursor-pointer rounded-md border border-danger-border bg-surface px-3 py-1.5 text-xs font-semibold text-danger-text"
          >
            Try again
          </button>
        </div>
      ) : null}

      {/* Warning banner if zero partner currencies enabled */}
      {!loadError && enabledPartnersCount === 0 ? (
        <div
          role="alert"
          className="rounded-lg border border-[#F59E0B]/50 bg-[#FEF3C7] px-4 py-3 text-sm text-[#92400E]"
        >
          <span className="font-semibold">
            No partner currencies are enabled yet.
          </span>{" "}
          Guests on{" "}
          <code className="rounded bg-white/70 px-1.5 py-0.5 text-xs">
            /currency-exchange
          </code>{" "}
          will see temporary unavailability until you enable at least one
          currency (such as <span className="font-semibold">MAD</span>) below.
        </div>
      ) : null}

      {/* Compact status strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-xs font-semibold text-[#4B616E]">New</p>
          <p
            className={`mt-1 tabular-nums text-2xl font-semibold ${
              newCount > 0 ? "text-[#AC402A]" : "text-[#142D3B]"
            }`}
          >
            {newCount}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-xs font-semibold text-[#4B616E]">Contacted</p>
          <p className="mt-1 tabular-nums text-2xl font-semibold text-[#142D3B]">
            {contactedCount}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-xs font-semibold text-[#4B616E]">Completed</p>
          <p className="mt-1 tabular-nums text-2xl font-semibold text-[#142D3B]">
            {completedCount}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-xs font-semibold text-[#4B616E]">
            Active partner currencies
          </p>
          <p className="mt-1 tabular-nums text-2xl font-semibold text-[#142D3B]">
            {enabledPartnersCount}
          </p>
        </div>
      </div>

      {/* Unified Filter Bar */}
      <form
        onSubmit={applyUrlFilters}
        className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-white p-4 md:grid-cols-12"
      >
        <div className="relative md:col-span-5">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B7280]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchRef}
            onChange={(e) => setSearchRef(e.target.value)}
            placeholder="Search FX reference, currency, WeChat, or phone…"
            aria-label="Search currency exchange requests"
            className="block w-full rounded-md border border-border-strong bg-white py-2 pl-9 pr-3 text-sm text-[#142D3B] placeholder:text-[#6B7280]"
          />
        </div>

        <div className="md:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "" | CurrencyExchangeStatus)
            }
            aria-label="Filter by status"
            className="block w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm text-[#142D3B]"
          >
            <option value="">All statuses</option>
            {EXCHANGE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value)}
            aria-label="Filter by currency direction"
            className="block w-full rounded-md border border-border-strong bg-white px-3 py-2 text-sm text-[#142D3B]"
          >
            <option value="">All directions</option>
            <option value="TO_RMB">Foreign currency → RMB</option>
            <option value="FROM_RMB">RMB → Foreign currency</option>
          </select>
        </div>

        <div className="flex gap-2 md:col-span-2">
          <button
            type="submit"
            className="flex-1 rounded-md bg-[#142D3B] px-3 py-2 text-sm font-medium text-white hover:bg-[#0e202a]"
          >
            Filter
          </button>
          {hasActiveFilters || searchRef || statusFilter || directionFilter ? (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-md border border-border-strong bg-white px-2.5 py-2 text-xs font-medium text-[#4B616E] hover:text-[#142D3B]"
            >
              Reset
            </button>
          ) : null}
        </div>
      </form>

      {/* Requests table / cards */}
      <section className="rounded-lg border border-border bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5">
          <h2 className="text-base font-semibold text-[#142D3B]">
            Quote requests ({totalFilteredCount ?? requestsList.length})
          </h2>
          <span className="text-xs text-[#4B616E]">
            Every request has Chinese yuan (RMB) on one side.
          </span>
        </div>

        {requestError ? (
          <div
            role="alert"
            className="mx-4 mt-4 rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#991B1B]"
          >
            {requestError}
          </div>
        ) : null}

        {requestsList.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[#4B616E]">
            <p>
              {hasActiveFilters
                ? "No exchange requests match the current filters."
                : "No currency exchange requests yet."}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 rounded-md border border-border-strong bg-white px-3.5 py-1.5 text-xs font-semibold text-[#142D3B] hover:bg-surface-subtle"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-[#4B616E]">
                    <th className="px-4 py-3 sm:px-5">Reference</th>
                    <th className="px-4 py-3">Received</th>
                    <th className="px-4 py-3">Direction</th>
                    <th className="px-4 py-3 text-right">Specified amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right sm:pr-5">Next action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {requestsList.map((item) => {
                    const sourceShort =
                      item.sourceShortLabel ||
                      currencyShort(item.sourceCurrencyCode);
                    const targetShort =
                      item.targetShortLabel ||
                      currencyShort(item.targetCurrencyCode);
                    const summary = formatExchangeSideSummary({
                      amountOffered: item.amountOffered,
                      amountSide: item.amountSide,
                      sourceShortLabel: sourceShort,
                      targetShortLabel: targetShort,
                      amountShortLabel: item.amountShortLabel,
                    });
                    const isNew = item.status === "New";
                    const detailHref = `${adminHref(`/currency-exchange/${item.id}`)}?returnTo=${encodeURIComponent(resolvedReturnTo)}`;

                    return (
                      <tr key={item.id} className="hover:bg-surface-subtle">
                        <td className="px-4 py-3.5 sm:px-5">
                          <ScrollSaveLink
                            href={detailHref}
                            storageKey="admin-exchange"
                            className="tabular-nums font-mono font-semibold text-[#AC402A] underline"
                          >
                            {item.referenceCode}
                          </ScrollSaveLink>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#4B616E]">
                          <div className="tabular-nums text-[#142D3B]">
                            {formatDateTimeShort(item.createdAt)}
                          </div>
                          {isNew ? (
                            <div className="font-semibold text-[#92400E]">
                              {formatWaitingTime(item.createdAt)}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#142D3B]">
                          <div className="inline-flex items-center gap-1 font-semibold">
                            <span>{sourceShort}</span>
                            <ArrowRight
                              className="h-3.5 w-3.5 text-[#6B7280]"
                              aria-hidden="true"
                            />
                            <span>{targetShort}</span>
                          </div>
                          <div className="text-[#4B616E]">
                            {item.sourceCurrencyLabel} →{" "}
                            {item.targetCurrencyLabel}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${
                                summary.side === "want"
                                  ? "border-accent/40 bg-accent-tint text-accent"
                                  : "border-info-border bg-info-bg text-info-text"
                              }`}
                            >
                              {summary.side === "want"
                                ? "Wants to receive"
                                : "Has"}
                            </span>
                            <span className="tabular-nums font-semibold text-ink">
                              {summary.headline}
                            </span>
                          </div>
                          <div className="text-xs text-ink-muted">
                            {summary.amountSideLabel}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <ExchangeStatusBadge status={item.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right sm:pr-5">
                          <div className="inline-flex items-center gap-2">
                            <AdminContactMenu
                              buttonLabel="Contact guest"
                              roleLabel={`Exchange guest · ${item.referenceCode}`}
                              align="right"
                              compact
                              person={{
                                fullName: `Guest (${item.wechatId})`,
                                phoneE164: item.phoneE164,
                                whatsappE164: item.whatsappE164,
                                wechatId: item.wechatId,
                                phoneSameAsWhatsapp: item.phoneSameAsWhatsapp,
                              }}
                              prefillMessage={`Hello! Regarding your CNPassengers currency exchange request ${item.referenceCode} (${summary.headline}), here is our private quote:`}
                              footerSlot={
                                isNew ? (
                                  <button
                                    type="button"
                                    disabled={busyRequestId === item.id}
                                    onClick={() =>
                                      handleMarkContacted(item.id)
                                    }
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#AC402A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#913421] disabled:opacity-60"
                                  >
                                    <CheckCircle2
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    {busyRequestId === item.id
                                      ? "Recording…"
                                      : "Mark Contacted"}
                                  </button>
                                ) : undefined
                              }
                            />
                            <ScrollSaveLink
                              href={detailHref}
                              storageKey="admin-exchange"
                              className="rounded-md border border-[#142D3B] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#142D3B] hover:bg-[#142D3B] hover:text-white"
                            >
                              Open
                            </ScrollSaveLink>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-border md:hidden">
              {requestsList.map((item) => {
                const sourceShort =
                  item.sourceShortLabel ||
                  currencyShort(item.sourceCurrencyCode);
                const targetShort =
                  item.targetShortLabel ||
                  currencyShort(item.targetCurrencyCode);
                const summary = formatExchangeSideSummary({
                  amountOffered: item.amountOffered,
                  amountSide: item.amountSide,
                  sourceShortLabel: sourceShort,
                  targetShortLabel: targetShort,
                  amountShortLabel: item.amountShortLabel,
                });
                const isNew = item.status === "New";
                const detailHref = `${adminHref(`/currency-exchange/${item.id}`)}?returnTo=${encodeURIComponent(resolvedReturnTo)}`;

                return (
                  <div key={item.id} className="space-y-2 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <ScrollSaveLink
                        href={detailHref}
                        storageKey="admin-exchange"
                        className="tabular-nums font-mono text-sm font-semibold text-[#AC402A] underline"
                      >
                        {item.referenceCode}
                      </ScrollSaveLink>
                      <ExchangeStatusBadge status={item.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${
                          summary.side === "want"
                            ? "border-accent/40 bg-accent-tint text-accent"
                            : "border-info-border bg-info-bg text-info-text"
                        }`}
                      >
                        {summary.side === "want" ? "Wants to receive" : "Has"}
                      </span>
                      <p className="tabular-nums text-sm font-semibold text-ink">
                        {summary.headline}
                      </p>
                    </div>
                    <p className="text-xs text-[#4B616E]">
                      {summary.directionLabel} · Received{" "}
                      {formatDateTimeShort(item.createdAt)}
                      {isNew ? (
                        <span className="ml-1.5 font-semibold text-[#92400E]">
                          ({formatWaitingTime(item.createdAt)})
                        </span>
                      ) : null}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <AdminContactMenu
                        buttonLabel="Contact guest"
                        roleLabel={`Exchange guest · ${item.referenceCode}`}
                        compact
                        person={{
                          fullName: `Guest (${item.wechatId})`,
                          phoneE164: item.phoneE164,
                          whatsappE164: item.whatsappE164,
                          wechatId: item.wechatId,
                          phoneSameAsWhatsapp: item.phoneSameAsWhatsapp,
                        }}
                        footerSlot={
                          isNew ? (
                            <button
                              type="button"
                              disabled={busyRequestId === item.id}
                              onClick={() => handleMarkContacted(item.id)}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#AC402A] px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              {busyRequestId === item.id
                                ? "Recording…"
                                : "Mark Contacted"}
                            </button>
                          ) : undefined
                        }
                      />
                      <ScrollSaveLink
                        href={detailHref}
                        storageKey="admin-exchange"
                        className="rounded-md border border-[#142D3B] bg-white px-3 py-1.5 text-xs font-semibold text-[#142D3B]"
                      >
                        Open
                      </ScrollSaveLink>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Supported currencies section */}
      <section
        id="supported-currencies"
        className="rounded-lg border border-border bg-white p-5"
      >
        <div className="border-b border-border pb-4">
          <h2 className="text-base font-semibold text-[#142D3B]">
            Supported currencies
          </h2>
          <p className="mt-1 text-xs text-[#4B616E]">
            Chinese yuan (RMB) is the permanent base currency. Enable or disable
            currencies visitors can pair with RMB, or add another ISO currency.
          </p>
        </div>

        {currencyError ? (
          <div
            role="alert"
            className="mt-4 rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#991B1B]"
          >
            {currencyError}
          </div>
        ) : null}

        <form
          onSubmit={handleAddCurrency}
          className="mt-4 flex flex-col gap-2 rounded-md border border-border bg-surface-subtle p-3.5 sm:flex-row sm:items-end"
        >
          <div className="flex-1 space-y-1">
            <label
              htmlFor="catalog-search"
              className="block text-xs font-semibold text-[#142D3B]"
            >
              Add another currency
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                id="catalog-search"
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search code or currency name (e.g. CHF)…"
                className="w-full rounded-md border border-border-strong bg-white px-3 py-1.5 text-xs text-[#142D3B]"
              />
              <select
                value={selectedCatalogCode}
                onChange={(e) => setSelectedCatalogCode(e.target.value)}
                aria-label="Select ISO currency to add"
                className="w-full rounded-md border border-border-strong bg-white px-3 py-1.5 text-xs text-[#142D3B]"
              >
                <option value="">Select currency to add…</option>
                {availableCatalogCurrencies.map((entry) => (
                  <option key={entry.code} value={entry.code}>
                    {entry.name} ({entry.code})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={!selectedCatalogCode || addingCurrency}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#142D3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0e202a] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {addingCurrency ? "Adding…" : "Add & enable"}
          </button>
        </form>

        {confirmDisableCurrency ? (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-xs text-danger-text"
          >
            <p className="font-medium">
              Disable <strong>{confirmDisableCurrency.displayLabel}</strong> for
              new exchange quotes? Historical exchange requests will remain
              readable.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyCurrencyCode === confirmDisableCurrency.code}
                onClick={() => handleToggleCurrency(confirmDisableCurrency)}
                className="cursor-pointer rounded-md bg-danger-text px-3 py-1.5 font-semibold text-white hover:bg-[#7F1616] disabled:opacity-60"
              >
                {busyCurrencyCode === confirmDisableCurrency.code
                  ? "Disabling…"
                  : `Confirm disable ${confirmDisableCurrency.code}`}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDisableCurrency(null)}
                className="cursor-pointer rounded-md border border-danger-border bg-surface px-3 py-1.5 font-medium text-danger-text"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}

        <div className="mt-4 divide-y divide-border">
          {sortedCurrencies.map((currency) => (
            <div
              key={currency.code}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="tabular-nums inline-flex min-w-12 items-center justify-center rounded border border-border-strong bg-surface-subtle px-2 py-0.5 font-mono text-xs font-semibold text-[#142D3B]">
                  {currency.code}
                </span>
                <div>
                  <p className="text-sm font-medium text-[#142D3B]">
                    {currency.displayLabel}
                  </p>
                  {currency.isBase ? (
                    <p className="text-xs text-[#4B616E]">
                      Permanent base currency (stored as CNY, displayed as RMB)
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                    currency.enabled
                      ? "border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]"
                      : "border-border-strong bg-canvas-ops text-[#4B5563]"
                  }`}
                >
                  {currency.enabled ? "Enabled" : "Disabled"}
                </span>

                {currency.isBase ? (
                  <span className="text-xs font-medium text-[#4B616E]">
                    Always active
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyCurrencyCode === currency.code}
                    onClick={() => {
                      if (currency.enabled) {
                        setConfirmDisableCurrency(currency);
                      } else {
                        handleToggleCurrency(currency);
                      }
                    }}
                    className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                      currency.enabled
                        ? "border border-border-strong bg-surface text-ink hover:bg-surface-subtle"
                        : "bg-accent text-white hover:bg-accent-hover"
                    }`}
                  >
                    {busyCurrencyCode === currency.code
                      ? "Saving…"
                      : currency.enabled
                        ? "Disable"
                        : "Enable"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
