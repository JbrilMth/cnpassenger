"use client";

import { ArrowLeftRight, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { AlertBanner, buttonClass } from "@/components/ui/primitives";
import {
  BASE_RMB_OPTION,
  computeSourceOnTargetChange,
  sanitizePositiveAmountQuery,
  shouldClearAmountOnInputChange,
  type ExchangeAmountSide,
  type ExchangeCurrencyOption,
} from "@/lib/domain/exchange-helpers";

export interface HomepageExchangeSlipProps {
  baseCurrency?: ExchangeCurrencyOption;
  partnerCurrencies: ExchangeCurrencyOption[];
  initialLoadError?: boolean;
}

export function HomepageExchangeSlip({
  baseCurrency = BASE_RMB_OPTION,
  partnerCurrencies: initialPartners,
  initialLoadError = false,
}: HomepageExchangeSlipProps) {
  const router = useRouter();
  const sourceId = useId();
  const targetId = useId();
  const amountModeId = useId();
  const amountId = useId();

  const sourceRef = useRef<HTMLSelectElement>(null);
  const targetRef = useRef<HTMLSelectElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  const [base, setBase] = useState<ExchangeCurrencyOption>(baseCurrency);
  const [partners, setPartners] =
    useState<ExchangeCurrencyOption[]>(initialPartners);
  const [loadError, setLoadError] = useState<boolean>(initialLoadError);
  const [retrying, setRetrying] = useState(false);

  // Start unselected and empty — zero fixed partner currency or sample amounts
  const [sourceCode, setSourceCode] = useState<string>("");
  const [targetCode, setTargetCode] = useState<string>("");
  const [amountSide, setAmountSide] = useState<ExchangeAmountSide>("have");
  const [amount, setAmount] = useState("");
  const [amountClearedNotice, setAmountClearedNotice] = useState(false);
  const [fieldError, setFieldError] = useState<{
    field: "source" | "target" | "amount";
    message: string;
  } | null>(null);

  const paused = !loadError && partners.length === 0;
  const allOptions = [base, ...partners];

  // When one side is RMB, the other side offers partner currencies so RMB<->RMB cannot be chosen.
  // When both sides are empty or a partner is selected, both dropdowns stay interactive and enforce RMB on the opposite side.
  const sourceOptions = targetCode === base.code ? partners : allOptions;
  const targetOptions = sourceCode === base.code ? partners : allOptions;

  const selectedSource = allOptions.find((c) => c.code === sourceCode) ?? null;
  const selectedTarget = allOptions.find((c) => c.code === targetCode) ?? null;
  const canSwap = Boolean(
    selectedSource && selectedTarget && sourceCode !== targetCode
  );

  const activeCurrency =
    amountSide === "have" ? selectedSource : selectedTarget;
  const activeShortLabel = activeCurrency?.shortLabel ?? "";

  async function handleRetry() {
    setRetrying(true);
    try {
      const res = await fetch("/api/exchange/currencies", { cache: "no-store" });
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const data = (await res.json()) as {
        base?: ExchangeCurrencyOption;
        partners?: ExchangeCurrencyOption[];
      };
      setBase(data.base ?? BASE_RMB_OPTION);
      setPartners(data.partners ?? []);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setRetrying(false);
    }
  }

  function applyAmountPreservation(next: {
    nextSource: string;
    nextTarget: string;
    nextSide: ExchangeAmountSide;
  }) {
    const prevActive = amountSide === "have" ? sourceCode : targetCode;
    const nextActive =
      next.nextSide === "have" ? next.nextSource : next.nextTarget;

    if (
      amount.trim() !== "" &&
      shouldClearAmountOnInputChange({
        prevCurrencyCode: prevActive,
        nextCurrencyCode: nextActive,
        prevSide: amountSide,
        nextSide: next.nextSide,
      })
    ) {
      setAmount("");
      setAmountClearedNotice(true);
    }
  }

  function handleSourceChange(nextSource: string) {
    let nextTarget = targetCode;
    if (!nextSource) {
      nextTarget = targetCode === base.code ? targetCode : "";
    } else if (nextSource === base.code) {
      nextTarget = partners.some((p) => p.code === targetCode)
        ? targetCode
        : "";
    } else if (partners.some((p) => p.code === nextSource)) {
      nextTarget = base.code;
    }

    applyAmountPreservation({
      nextSource,
      nextTarget,
      nextSide: amountSide,
    });
    setSourceCode(nextSource);
    setTargetCode(nextTarget);
    setFieldError(null);
  }

  function handleTargetChange(nextTarget: string) {
    const nextSource = computeSourceOnTargetChange(
      nextTarget,
      sourceCode,
      partners
    );
    applyAmountPreservation({
      nextSource,
      nextTarget,
      nextSide: amountSide,
    });
    setSourceCode(nextSource);
    setTargetCode(nextTarget);
    setFieldError(null);
  }

  function handleSwap() {
    if (!canSwap) return;
    const nextSource = targetCode;
    const nextTarget = sourceCode;
    applyAmountPreservation({
      nextSource,
      nextTarget,
      nextSide: amountSide,
    });
    setSourceCode(nextSource);
    setTargetCode(nextTarget);
    setFieldError(null);
  }

  function handleAmountSideChange(nextSide: ExchangeAmountSide) {
    if (nextSide === amountSide) return;
    applyAmountPreservation({
      nextSource: sourceCode,
      nextTarget: targetCode,
      nextSide,
    });
    setAmountSide(nextSide);
    setFieldError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loadError || paused) return;

    const rawTrimmed = amount.trim();

    // Direct entry to guest exchange page if visitor has not entered anything yet
    if (!sourceCode && !targetCode && !rawTrimmed) {
      router.push("/currency-exchange");
      return;
    }

    if (!sourceCode) {
      setFieldError({
        field: "source",
        message: "Select the currency you have.",
      });
      sourceRef.current?.focus();
      return;
    }

    if (!targetCode) {
      setFieldError({
        field: "target",
        message: "Select the currency you want.",
      });
      targetRef.current?.focus();
      return;
    }

    const cleanedAmount = sanitizePositiveAmountQuery(rawTrimmed);
    if (rawTrimmed !== "" && !cleanedAmount) {
      setFieldError({
        field: "amount",
        message: "Enter a positive amount (up to 2 decimal places).",
      });
      amountRef.current?.focus();
      return;
    }

    const params = new URLSearchParams({
      from: sourceCode,
      to: targetCode,
      side: amountSide,
    });
    if (cleanedAmount) {
      params.set("amount", cleanedAmount);
    }

    router.push(`/currency-exchange?${params.toString()}`);
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_14px_34px_-14px_rgba(20,45,59,0.18)]">
        <AlertBanner
          tone="error"
          title="We couldn’t load available currencies right now."
          action={
            <button
              type="button"
              onClick={handleRetry}
              disabled={retrying}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              {retrying ? "Loading…" : "Try again"}
            </button>
          }
        >
          Please try again, or open the exchange form directly.
        </AlertBanner>
      </div>
    );
  }

  if (paused) {
    return (
      <div className="rounded-2xl border border-border bg-surface px-6 py-5 text-center shadow-[0_14px_34px_-14px_rgba(20,45,59,0.16)]">
        <p role="status" className="text-base font-medium text-ink">
          Currency exchange requests are currently paused.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full min-w-0 rounded-2xl border border-border/80 bg-surface p-3 shadow-[0_14px_34px_-14px_rgba(20,45,59,0.2)] sm:p-4 lg:flex lg:items-center lg:gap-0 lg:px-4 lg:py-3"
      >
        {/* Row 1 (mobile) / Left pair (desktop): I have + Swap + I want */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 border-b border-border pb-3.5 sm:gap-2 lg:flex lg:flex-[1.75] lg:items-center lg:gap-0 lg:border-b-0 lg:pb-0">
          {/* Segment 1: I have */}
          <div className="min-w-0 flex-1 lg:px-3">
            <label
              htmlFor={sourceId}
              className="block text-xs font-semibold text-ink sm:text-[13px]"
            >
              I have
            </label>
            <div
              className={`relative mt-1 flex min-h-[38px] items-center rounded-md transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
                fieldError?.field === "source" ? "ring-1 ring-danger-text" : ""
              }`}
            >
              <div className="pointer-events-none flex w-full min-w-0 items-center justify-between gap-1.5 pr-1">
                {selectedSource ? (
                  <div className="min-w-0">
                    <span className="block text-[14px] font-semibold leading-tight text-ink lg:hidden">
                      {selectedSource.shortLabel}
                    </span>
                    <span className="block truncate text-[11px] leading-tight text-ink-muted lg:hidden">
                      {selectedSource.name}
                    </span>
                    <span className="hidden truncate text-[15px] font-medium text-ink lg:block">
                      {selectedSource.displayLabel}
                    </span>
                  </div>
                ) : (
                  <span className="truncate text-[13px] text-ink-subtle sm:text-[15px]">
                    Select currency
                  </span>
                )}
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
              </div>
              <select
                ref={sourceRef}
                id={sourceId}
                value={sourceCode}
                onChange={(e) => handleSourceChange(e.target.value)}
                aria-invalid={fieldError?.field === "source"}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              >
                <option value="">Select currency</option>
                {sourceOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.displayLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Swap button */}
          <div className="flex shrink-0 items-center justify-center lg:px-2">
            <button
              type="button"
              onClick={handleSwap}
              disabled={!canSwap}
              aria-label="Swap currencies"
              title={
                canSwap
                  ? "Swap currencies"
                  : "Select both currencies to swap"
              }
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border bg-canvas-soft text-ink transition-colors duration-150 hover:border-border-strong hover:bg-border/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 lg:h-10 lg:w-10"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Thin desktop divider between swap button and I want */}
          <div
            aria-hidden="true"
            className="hidden h-10 w-px shrink-0 bg-border lg:mx-2 lg:block"
          />

          {/* Segment 2: I want */}
          <div className="min-w-0 flex-1 lg:px-3">
            <label
              htmlFor={targetId}
              className="block text-xs font-semibold text-ink sm:text-[13px]"
            >
              I want
            </label>
            <div
              className={`relative mt-1 flex min-h-[38px] items-center rounded-md transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
                fieldError?.field === "target" ? "ring-1 ring-danger-text" : ""
              }`}
            >
              <div className="pointer-events-none flex w-full min-w-0 items-center justify-between gap-1.5 pr-1">
                {selectedTarget ? (
                  <div className="min-w-0">
                    <span className="block text-[14px] font-semibold leading-tight text-ink lg:hidden">
                      {selectedTarget.shortLabel}
                    </span>
                    <span className="block truncate text-[11px] leading-tight text-ink-muted lg:hidden">
                      {selectedTarget.name}
                    </span>
                    <span className="hidden truncate text-[15px] font-medium text-ink lg:block">
                      {selectedTarget.displayLabel}
                    </span>
                  </div>
                ) : (
                  <span className="truncate text-[13px] text-ink-subtle sm:text-[15px]">
                    Select currency
                  </span>
                )}
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
              </div>
              <select
                ref={targetRef}
                id={targetId}
                value={targetCode}
                onChange={(e) => handleTargetChange(e.target.value)}
                aria-invalid={fieldError?.field === "target"}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              >
                <option value="">Select currency</option>
                {targetOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.displayLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Thin desktop divider between I want and Amount */}
        <div
          aria-hidden="true"
          className="hidden h-10 w-px shrink-0 bg-border lg:mx-2 lg:block"
        />

        {/* Row 2 (mobile) / Segment 3 (desktop): Amount mode dropdown + Amount input */}
        <div className="min-w-0 border-b border-border py-3.5 lg:flex-1 lg:border-b-0 lg:px-3 lg:py-0">
          <div className="relative inline-flex items-center rounded-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus">
            <label htmlFor={amountModeId} className="sr-only">
              Amount mode
            </label>
            <span
              aria-hidden="true"
              className="pointer-events-none inline-flex items-center gap-1 text-xs font-semibold text-ink sm:text-[13px]"
            >
              <span>
                {amountSide === "have" ? "Amount I have" : "Amount I want"}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-ink" />
            </span>
            <select
              id={amountModeId}
              value={amountSide}
              onChange={(e) =>
                handleAmountSideChange(e.target.value as ExchangeAmountSide)
              }
              aria-label="Amount mode"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              <option value="have">Amount I have</option>
              <option value="want">Amount I want</option>
            </select>
          </div>

          <div
            className={`mt-1 flex min-h-[38px] w-full min-w-0 items-center gap-2 rounded-md has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
              fieldError?.field === "amount" ? "ring-1 ring-danger-text" : ""
            }`}
          >
            <label htmlFor={amountId} className="sr-only">
              {amountSide === "have" ? "Amount I have" : "Amount I want"}
              {activeShortLabel ? ` (${activeShortLabel})` : ""}
            </label>
            <input
              ref={amountRef}
              id={amountId}
              type="text"
              inputMode="decimal"
              size={1}
              value={amount}
              placeholder="Enter your amount"
              onChange={(e) => {
                setAmount(e.target.value);
                if (amountClearedNotice) setAmountClearedNotice(false);
                if (fieldError?.field === "amount") setFieldError(null);
              }}
              aria-invalid={fieldError?.field === "amount"}
              style={{ outline: "none" }}
              className="tabular-nums w-full min-w-0 flex-1 bg-transparent text-base font-medium text-ink placeholder:font-normal placeholder:text-ink-subtle focus:outline-none focus-visible:outline-none lg:text-[15px]"
            />
            {activeShortLabel ? (
              <span
                key={`${amountSide}-${activeShortLabel}`}
                aria-live="polite"
                className="quote-figure-fade shrink-0 rounded bg-canvas-soft px-2 py-0.5 text-xs font-semibold tracking-wide text-ink"
              >
                {activeShortLabel}
              </span>
            ) : null}
          </div>
        </div>

        {/* Thin desktop divider between Amount and Quote CTA */}
        <div
          aria-hidden="true"
          className="hidden h-10 w-px shrink-0 bg-border lg:mx-3 lg:block"
        />

        {/* Row 3 (mobile) / Segment 4 (desktop): Burnt orange CTA */}
        <div className="pt-3.5 lg:shrink-0 lg:pl-1 lg:pt-0">
          <button
            type="submit"
            className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-xl bg-accent px-6 py-3 text-sm font-semibold whitespace-nowrap text-white transition-colors duration-150 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:text-[15px] lg:w-auto"
          >
            Get my exchange quote
          </button>
        </div>
      </form>

      {/* Inline validation error or amount-cleared notice cleanly below the bar */}
      {fieldError ? (
        <p
          role="alert"
          className="mt-2.5 text-center text-xs font-medium text-danger-text"
        >
          {fieldError.message}
        </p>
      ) : amountClearedNotice ? (
        <p
          role="status"
          className="mt-2.5 text-center text-xs font-medium text-accent"
        >
          Amount cleared—enter your new amount for this selection.
        </p>
      ) : null}
    </div>
  );
}
