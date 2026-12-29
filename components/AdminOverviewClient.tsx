"use client";

import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useAdminHref } from "@/components/AdminBasePathContext";
import { AdminContactMenu } from "@/components/AdminContactMenu";
import {
  ExchangeStatusBadge,
  ShipmentStageBadge,
  StatusBadge,
} from "@/components/StatusBadge";
import { AlertBanner, buttonClass } from "@/components/ui/primitives";
import type { Shipment } from "@/db/schema";
import {
  BASE_CURRENCY_CODE,
  BASE_CURRENCY_SHORT,
} from "@/lib/constants/currencies";
import type {
  AdminQueueSummaryCounts,
  WorkQueueCategory,
  WorkQueueItem,
} from "@/lib/domain/admin-queue";
import {
  formatDecimalDisplay,
  formatExchangeSideSummary,
  formatRmb,
  formatWaitingTime,
} from "@/lib/domain/format";

function shortCurrency(code: string): string {
  return code === BASE_CURRENCY_CODE ? BASE_CURRENCY_SHORT : code;
}

const SUMMARY_CARDS: Array<{
  key: Exclude<WorkQueueCategory, "all">;
  label: string;
  helper: string;
}> = [
  {
    key: "exchange",
    label: "New exchanges",
    helper: "Oldest first · 5–10 min reply",
  },
  {
    key: "deliveries",
    label: "Unmatched requests",
    helper: "Ready to match",
  },
  {
    key: "trips",
    label: "Trips to review",
    helper: "Submitted capacity",
  },
  {
    key: "shipments",
    label: "Awaiting pickup",
    helper: "Assigned shipments",
  },
];

const FILTER_TABS: Array<{ key: WorkQueueCategory; label: string }> = [
  { key: "all", label: "All" },
  { key: "exchange", label: "Exchange" },
  { key: "deliveries", label: "Deliveries" },
  { key: "trips", label: "Trips" },
  { key: "shipments", label: "Shipments" },
];

export function AdminOverviewClient({
  initialItems,
  manualShipments,
  loadError = false,
  adminBasePath,
}: {
  initialItems: WorkQueueItem[];
  manualShipments: Shipment[];
  loadError?: boolean;
  adminBasePath?: string;
}) {
  const router = useRouter();
  const adminHref = useAdminHref(adminBasePath);
  const [items, setItems] = useState<WorkQueueItem[]>(initialItems);
  const [category, setCategory] = useState<WorkQueueCategory>("all");
  const [busyExchangeId, setBusyExchangeId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Derive summary counts strictly from the same queue items so counts and rows always match.
  const counts: AdminQueueSummaryCounts = useMemo(() => {
    let newExchanges = 0;
    let unmatchedRequests = 0;
    let tripsToReview = 0;
    let awaitingPickup = 0;

    for (const item of items) {
      if (item.kind === "exchange") newExchanges += 1;
      else if (item.kind === "deliveries") unmatchedRequests += 1;
      else if (item.kind === "trips") tripsToReview += 1;
      else if (item.kind === "shipments") awaitingPickup += 1;
    }

    return {
      newExchanges,
      unmatchedRequests,
      tripsToReview,
      awaitingPickup,
    };
  }, [items]);

  const countByCategory: Record<WorkQueueCategory, number> = {
    all: items.length,
    exchange: counts.newExchanges,
    deliveries: counts.unmatchedRequests,
    trips: counts.tripsToReview,
    shipments: counts.awaitingPickup,
  };

  const activeCards = SUMMARY_CARDS.filter(
    (card) => countByCategory[card.key] > 0
  );
  const zeroCards = SUMMARY_CARDS.filter(
    (card) => countByCategory[card.key] === 0
  );

  const visibleItems = useMemo(() => {
    if (category === "all") return items;
    return items.filter((item) => item.kind === category);
  }, [items, category]);

  async function handleMarkExchangeContacted(exchangeId: string) {
    setBusyExchangeId(exchangeId);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/currency-exchange/${exchangeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_contacted" }),
      });
      const json = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setActionError(json?.error ?? "Could not mark guest as Contacted.");
        return;
      }

      setItems((prev) =>
        prev.filter(
          (item) => !(item.kind === "exchange" && item.id === exchangeId)
        )
      );
      router.refresh();
    } catch {
      setActionError("Network error updating currency exchange status.");
    } finally {
      setBusyExchangeId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Overview
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Work queue ordered for private contact, trip matching, and shipment
            coordination.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={adminHref("/requests/new")}
            prefetch={false}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            New request
          </Link>
          <Link
            href={adminHref("/trips/new")}
            prefetch={false}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            New trip
          </Link>
        </div>
      </div>

      {loadError ? (
        <AlertBanner
          tone="error"
          title="We couldn’t load the admin work queue right now."
          action={
            <button
              type="button"
              onClick={() => router.refresh()}
              className={buttonClass({ variant: "secondary", size: "sm" })}
            >
              Try again
            </button>
          }
        >
          Queue counts are unavailable until the database responds. Try
          reloading.
        </AlertBanner>
      ) : null}

      {/* Slim manual resolution alert only if active */}
      {!loadError && manualShipments.length > 0 ? (
        <AlertBanner
          tone="error"
          action={
            <Link
              href={adminHref("/shipments?manual=1")}
              prefetch={false}
              className="text-xs font-semibold underline"
            >
              Open flagged
            </Link>
          }
        >
          <span className="font-semibold">
            {manualShipments.length} shipment(s) flagged for manual resolution:
          </span>{" "}
          {manualShipments.map((s, idx) => (
            <span key={s.id}>
              {idx > 0 ? ", " : ""}
              <Link
                href={adminHref(`/shipments/${s.id}`)}
                prefetch={false}
                className="font-mono font-semibold underline"
              >
                {s.referenceCode}
              </Link>
            </span>
          ))}
        </AlertBanner>
      ) : null}

      {/* Active pending categories as prominent cards; zero-work categories collapsed to a compact summary */}
      {!loadError ? (
        <div className="space-y-3">
          {activeCards.length > 0 ? (
            <div
              role="group"
              aria-label="Pending work counts"
              className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${
                activeCards.length >= 4
                  ? "lg:grid-cols-4"
                  : activeCards.length === 3
                    ? "lg:grid-cols-3"
                    : "lg:grid-cols-2"
              }`}
            >
              {activeCards.map((card) => {
                const active = category === card.key;
                const val = countByCategory[card.key];
                const isUrgentExchange = card.key === "exchange" && val > 0;
                return (
                  <button
                    key={card.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setCategory((prev) =>
                        prev === card.key ? "all" : card.key
                      )
                    }
                    className={`cursor-pointer rounded-lg border p-4 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                      active
                        ? "border-accent bg-accent-tint"
                        : "border-border bg-surface hover:border-border-strong hover:bg-surface-subtle"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink-muted">
                        {card.label}
                      </span>
                      {active ? (
                        <span className="text-[11px] font-semibold text-accent">
                          Filtered
                        </span>
                      ) : null}
                    </div>
                    <p
                      className={`mt-1.5 tabular-nums text-2xl font-semibold ${
                        isUrgentExchange ? "text-accent" : "text-ink"
                      }`}
                    >
                      {val}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-subtle">
                      {card.helper}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : null}

          {zeroCards.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-border bg-surface px-4 py-2.5 text-xs text-ink-muted">
              <span className="font-semibold text-ink">
                {activeCards.length === 0
                  ? "All queues clear (0 pending):"
                  : "No pending items (0):"}
              </span>
              {zeroCards.map((card, index) => (
                <span key={card.key} className="inline-flex items-center gap-2">
                  {index > 0 ? (
                    <span aria-hidden="true" className="text-border-strong">
                      ·
                    </span>
                  ) : null}
                  <span>{card.label}</span>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Unified Work Queue */}
      {!loadError ? (
        <section className="rounded-lg border border-border bg-surface">
          {/* Filter toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="Filter queue"
            >
              {FILTER_TABS.map((tab) => {
                const selected = category === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setCategory(tab.key)}
                    className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                      selected
                        ? "bg-accent text-white"
                        : "bg-canvas-ops text-ink-muted hover:bg-border hover:text-ink"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`tabular-nums rounded px-1.5 py-0.5 text-[11px] ${
                        selected
                          ? "bg-white/20 text-white"
                          : "bg-surface text-ink"
                      }`}
                    >
                      {countByCategory[tab.key]}
                    </span>
                  </button>
                );
              })}
            </div>
            {category !== "all" ? (
              <button
                type="button"
                onClick={() => setCategory("all")}
                className="cursor-pointer text-xs font-medium text-accent hover:underline"
              >
                Show all
              </button>
            ) : null}
          </div>

          {actionError ? (
            <div className="mx-4 mt-4 sm:mx-5">
              <AlertBanner tone="error">{actionError}</AlertBanner>
            </div>
          ) : null}

          {visibleItems.length === 0 ? (
            <div className="px-6 py-12 text-center">
              {category === "all" || items.length === 0 ? (
                <p className="text-sm font-medium text-ink-muted">
                  You’re all caught up.
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-ink-muted">
                    No items waiting in this view.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCategory("all")}
                    className={buttonClass({ variant: "secondary", size: "sm" })}
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      <th className="px-4 py-3 sm:px-5">Reference</th>
                      <th className="px-4 py-3">Request or route</th>
                      <th className="px-4 py-3">Details</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right sm:pr-5">
                        Next action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {visibleItems.map((item) => {
                      if (item.kind === "exchange") {
                        const ex = item.exchange;
                        const sourceShort =
                          ex.sourceShortLabel ||
                          shortCurrency(ex.sourceCurrencyCode);
                        const targetShort =
                          ex.targetShortLabel ||
                          shortCurrency(ex.targetCurrencyCode);
                        const summary = formatExchangeSideSummary({
                          amountOffered: ex.amountOffered,
                          amountSide: ex.amountSide,
                          sourceShortLabel: sourceShort,
                          targetShortLabel: targetShort,
                          amountShortLabel: ex.amountShortLabel,
                        });
                        const busy = busyExchangeId === ex.id;

                        return (
                          <tr
                            key={`ex-${ex.id}`}
                            className="transition-colors duration-150 hover:bg-surface-subtle"
                          >
                            <td className="px-4 py-3.5 sm:px-5">
                              <Link
                                href={item.href}
                                className="tabular-nums font-mono font-semibold text-accent underline"
                              >
                                {ex.referenceCode}
                              </Link>
                              <div className="text-[11px] font-medium text-ink-subtle">
                                Currency exchange
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <div className="inline-flex items-center gap-1 font-semibold text-ink">
                                <span>{sourceShort}</span>
                                <ArrowRight
                                  className="h-3.5 w-3.5 text-ink-subtle"
                                  aria-hidden="true"
                                />
                                <span>{targetShort}</span>
                              </div>
                              <div className="text-xs text-ink-muted">
                                {ex.sourceCurrencyLabel} →{" "}
                                {ex.targetCurrencyLabel}
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <div className="flex flex-wrap items-center gap-1.5">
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
                              <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-warning-text">
                                <Clock
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                <span>{formatWaitingTime(ex.createdAt)}</span>
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <ExchangeStatusBadge status={ex.status} />
                            </td>

                            <td className="px-4 py-3.5 text-right sm:pr-5">
                              <div className="inline-flex items-center gap-2">
                                <AdminContactMenu
                                  buttonLabel="Contact guest"
                                  roleLabel={`Exchange guest · ${ex.referenceCode}`}
                                  align="right"
                                  compact
                                  person={{
                                    fullName: `Guest (${ex.wechatId})`,
                                    phoneE164: ex.phoneE164,
                                    whatsappE164: ex.whatsappE164,
                                    wechatId: ex.wechatId,
                                    phoneSameAsWhatsapp: ex.phoneSameAsWhatsapp,
                                  }}
                                  prefillMessage={`Hello! Regarding your CNPassengers currency exchange request ${ex.referenceCode} (${summary.headline}), here is our private quote:`}
                                  footerSlot={
                                    <div className="flex items-center justify-between gap-2">
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                          handleMarkExchangeContacted(ex.id)
                                        }
                                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
                                      >
                                        <CheckCircle2
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                        {busy ? "Recording…" : "Mark Contacted"}
                                      </button>
                                      <Link
                                        href={item.href}
                                        className="rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle"
                                      >
                                        Open
                                      </Link>
                                    </div>
                                  }
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      }

                      if (item.kind === "deliveries") {
                        const req = item.request;
                        return (
                          <tr
                            key={`rd-${req.id}`}
                            className="transition-colors duration-150 hover:bg-surface-subtle"
                          >
                            <td className="px-4 py-3.5 sm:px-5">
                              <Link
                                href={item.href}
                                className="tabular-nums font-mono font-semibold text-accent underline"
                              >
                                {req.referenceCode}
                              </Link>
                              <div className="text-[11px] font-medium text-ink-subtle">
                                Delivery request
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <div className="font-medium text-ink">
                                {req.pickupCity}, {req.pickupCountry} →{" "}
                                {req.destinationCity}, {req.destinationCountry}
                              </div>
                              <div className="text-xs text-ink-muted">
                                {item.customer.fullName} (@
                                {item.customer.username})
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <div className="tabular-nums font-semibold text-ink">
                                {formatDecimalDisplay(req.requestedWeightKg)} kg
                              </div>
                              <div className="max-w-xs truncate text-xs text-ink-muted">
                                {req.goodsDescription}
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <StatusBadge status={req.status} />
                            </td>

                            <td className="px-4 py-3.5 text-right sm:pr-5">
                              <Link
                                href={item.href}
                                className={buttonClass({
                                  variant: "primary",
                                  size: "sm",
                                })}
                              >
                                Open &amp; match
                              </Link>
                            </td>
                          </tr>
                        );
                      }

                      if (item.kind === "trips") {
                        const trip = item.trip;
                        return (
                          <tr
                            key={`ewt-${trip.id}`}
                            className="transition-colors duration-150 hover:bg-surface-subtle"
                          >
                            <td className="px-4 py-3.5 sm:px-5">
                              <Link
                                href={item.href}
                                className="tabular-nums font-mono font-semibold text-accent underline"
                              >
                                {trip.referenceCode}
                              </Link>
                              <div className="text-[11px] font-medium text-ink-subtle">
                                Traveler trip
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <div className="font-medium text-ink">
                                {trip.departureCity}, {trip.departureCountry} →{" "}
                                {trip.arrivalCity}, {trip.arrivalCountry}
                              </div>
                              <div className="text-xs text-ink-muted">
                                {item.traveler.fullName} (@
                                {item.traveler.username})
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <div className="tabular-nums font-semibold text-ink">
                                {formatDecimalDisplay(trip.remainingCapacityKg)}{" "}
                                kg of{" "}
                                {formatDecimalDisplay(trip.totalCapacityKg)} kg
                              </div>
                              <div className="tabular-nums text-xs text-ink-muted">
                                {formatRmb(trip.pricePerKgRmb)}/kg · Cutoff{" "}
                                {trip.receivingCutoffDate}
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <StatusBadge status={trip.status} />
                            </td>

                            <td className="px-4 py-3.5 text-right sm:pr-5">
                              <Link
                                href={item.href}
                                className="inline-flex min-h-[36px] items-center justify-center rounded-md border border-navy bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors duration-150 hover:bg-navy hover:text-white"
                              >
                                Review trip
                              </Link>
                            </td>
                          </tr>
                        );
                      }

                      const s = item.shipment;
                      return (
                        <tr
                          key={`shp-${s.id}`}
                          className="transition-colors duration-150 hover:bg-surface-subtle"
                        >
                          <td className="px-4 py-3.5 sm:px-5">
                            <Link
                              href={item.href}
                              className="tabular-nums font-mono font-semibold text-accent underline"
                            >
                              {s.referenceCode}
                            </Link>
                            <div className="text-[11px] font-medium text-ink-subtle">
                              Assigned shipment
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <div className="font-medium text-ink">
                              {s.routeSnapshot}
                            </div>
                            <div className="tabular-nums font-mono text-xs text-ink-muted">
                              {s.requestRefSnapshot} → {s.tripRefSnapshot}
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <div className="tabular-nums font-semibold text-ink">
                              {formatDecimalDisplay(s.agreedWeightKg)} kg ·{" "}
                              {formatRmb(s.baseDeliveryPriceRmb)}
                            </div>
                            <div className="text-xs text-ink-muted">
                              {s.customerNameSnapshot} → {s.travelerNameSnapshot}
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <ShipmentStageBadge stage={s.stage} />
                          </td>

                          <td className="px-4 py-3.5 text-right sm:pr-5">
                            <Link
                              href={item.href}
                              className="inline-flex min-h-[36px] items-center justify-center rounded-md border border-navy bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors duration-150 hover:bg-navy hover:text-white"
                            >
                              Open shipment
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile compact queue cards */}
              <div className="divide-y divide-border md:hidden">
                {visibleItems.map((item) => {
                  if (item.kind === "exchange") {
                    const ex = item.exchange;
                    const sourceShort =
                      ex.sourceShortLabel ||
                      shortCurrency(ex.sourceCurrencyCode);
                    const targetShort =
                      ex.targetShortLabel ||
                      shortCurrency(ex.targetCurrencyCode);
                    const summary = formatExchangeSideSummary({
                      amountOffered: ex.amountOffered,
                      amountSide: ex.amountSide,
                      sourceShortLabel: sourceShort,
                      targetShortLabel: targetShort,
                      amountShortLabel: ex.amountShortLabel,
                    });
                    const busy = busyExchangeId === ex.id;

                    return (
                      <div key={`m-ex-${ex.id}`} className="space-y-2.5 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Link
                              href={item.href}
                              className="tabular-nums font-mono text-sm font-semibold text-accent underline"
                            >
                              {ex.referenceCode}
                            </Link>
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
                          </div>
                          <ExchangeStatusBadge status={ex.status} />
                        </div>
                        <p className="tabular-nums text-sm font-semibold text-ink">
                          {summary.headline}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                          <span>{summary.directionLabel}</span>
                          <span className="font-semibold text-warning-text">
                            {formatWaitingTime(ex.createdAt)}
                          </span>
                        </div>
                        <div className="pt-1">
                          <AdminContactMenu
                            buttonLabel="Contact guest"
                            roleLabel={`Exchange guest · ${ex.referenceCode}`}
                            compact
                            person={{
                              fullName: `Guest (${ex.wechatId})`,
                              phoneE164: ex.phoneE164,
                              whatsappE164: ex.whatsappE164,
                              wechatId: ex.wechatId,
                              phoneSameAsWhatsapp: ex.phoneSameAsWhatsapp,
                            }}
                            prefillMessage={`Hello! Regarding your CNPassengers currency exchange request ${ex.referenceCode} (${summary.headline}), here is our private quote:`}
                            footerSlot={
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleMarkExchangeContacted(ex.id)
                                  }
                                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                                >
                                  {busy ? "Recording…" : "Mark Contacted"}
                                </button>
                                <Link
                                  href={item.href}
                                  className="rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink"
                                >
                                  Open
                                </Link>
                              </div>
                            }
                          />
                        </div>
                      </div>
                    );
                  }

                  if (item.kind === "deliveries") {
                    const req = item.request;
                    return (
                      <div key={`m-rd-${req.id}`} className="space-y-2 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={item.href}
                            className="tabular-nums font-mono text-sm font-semibold text-accent underline"
                          >
                            {req.referenceCode}
                          </Link>
                          <StatusBadge status={req.status} />
                        </div>
                        <p className="text-sm font-medium text-ink">
                          {req.pickupCity}, {req.pickupCountry} →{" "}
                          {req.destinationCity}, {req.destinationCountry}
                        </p>
                        <p className="tabular-nums text-xs text-ink-muted">
                          {formatDecimalDisplay(req.requestedWeightKg)} kg ·{" "}
                          {item.customer.fullName}
                        </p>
                        <div>
                          <Link
                            href={item.href}
                            className={buttonClass({
                              variant: "primary",
                              size: "sm",
                            })}
                          >
                            Open &amp; match
                          </Link>
                        </div>
                      </div>
                    );
                  }

                  if (item.kind === "trips") {
                    const trip = item.trip;
                    return (
                      <div key={`m-ewt-${trip.id}`} className="space-y-2 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={item.href}
                            className="tabular-nums font-mono text-sm font-semibold text-accent underline"
                          >
                            {trip.referenceCode}
                          </Link>
                          <StatusBadge status={trip.status} />
                        </div>
                        <p className="text-sm font-medium text-ink">
                          {trip.departureCity}, {trip.departureCountry} →{" "}
                          {trip.arrivalCity}, {trip.arrivalCountry}
                        </p>
                        <p className="tabular-nums text-xs text-ink-muted">
                          {formatDecimalDisplay(trip.remainingCapacityKg)} of{" "}
                          {formatDecimalDisplay(trip.totalCapacityKg)} kg ·{" "}
                          {formatRmb(trip.pricePerKgRmb)}/kg
                        </p>
                        <div>
                          <Link
                            href={item.href}
                            className="inline-flex min-h-[36px] items-center rounded-md border border-navy bg-surface px-3 py-1.5 text-xs font-semibold text-ink"
                          >
                            Review trip
                          </Link>
                        </div>
                      </div>
                    );
                  }

                  const s = item.shipment;
                  return (
                    <div key={`m-shp-${s.id}`} className="space-y-2 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={item.href}
                          className="tabular-nums font-mono text-sm font-semibold text-accent underline"
                        >
                          {s.referenceCode}
                        </Link>
                        <ShipmentStageBadge stage={s.stage} />
                      </div>
                      <p className="text-sm font-medium text-ink">
                        {s.routeSnapshot}
                      </p>
                      <p className="tabular-nums text-xs text-ink-muted">
                        {formatDecimalDisplay(s.agreedWeightKg)} kg ·{" "}
                        {formatRmb(s.baseDeliveryPriceRmb)}
                      </p>
                      <div>
                        <Link
                          href={item.href}
                          className="inline-flex min-h-[36px] items-center rounded-md border border-navy bg-surface px-3 py-1.5 text-xs font-semibold text-ink"
                        >
                          Open shipment
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
