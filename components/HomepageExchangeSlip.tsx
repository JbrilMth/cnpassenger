"use client";

import { ArrowLeftRight, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AlertBanner, buttonClass } from "@/components/ui/primitives";
import {
  BASE_RMB_OPTION,
  computeSourceOnTargetChange,
  sanitizePositiveAmountQuery,
  shouldClearAmountOnInputChange,
  type ExchangeAmountSide,
  type ExchangeCurrencyOption,
} from "@/lib/domain/exchange-helpers";
import {
  DEFAULT_LOCALE,
  formatEditableDecimalForLocale,
  localizeCurrencyOption,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import {
  clearFormDraft,
  hydrateFormDraftOnMount,
  setFormDraft,
} from "@/lib/i18n/form-draft-store";
import { getMessages } from "@/lib/i18n/messages";

export interface HomepageExchangeSlipProps {
  baseCurrency?: ExchangeCurrencyOption;
  partnerCurrencies: ExchangeCurrencyOption[];
  initialLoadError?: boolean;
  locale?: Locale;
}

type BookingBarErrorCode = "selectSource" | "selectTarget" | "invalidAmount";

interface HomepageExchangeDraft {
  sourceCode: string;
  targetCode: string;
  amountSide: ExchangeAmountSide;
  amount: string;
  amountClearedNotice: boolean;
  errorCode: BookingBarErrorCode | null;
}

export function HomepageExchangeSlip({
  baseCurrency = BASE_RMB_OPTION,
  partnerCurrencies: initialPartners,
  initialLoadError = false,
  locale = DEFAULT_LOCALE,
}: HomepageExchangeSlipProps) {
  const router = useRouter();
  const sourceId = useId();
  const targetId = useId();
  const amountModeId = useId();
  const amountId = useId();
  const t = getMessages(locale).home.exchange;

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
  const [errorCode, setErrorCode] = useState<BookingBarErrorCode | null>(null);

  const localizedBase = useMemo(
    () => localizeCurrencyOption(base, locale),
    [base, locale]
  );

  const localizedPartners = useMemo(
    () =>
      partners
        .map((p) => localizeCurrencyOption(p, locale))
        .sort((a, b) =>
          a.name.localeCompare(b.name, locale === "fr" ? "fr" : "en")
        ),
    [partners, locale]
  );

  // Restore any in-progress booking bar state after switching EN <-> FR
  useEffect(() => {
    return hydrateFormDraftOnMount<HomepageExchangeDraft>(
      "homepage-exchange",
      (draft) => {
        const validCodes = new Set([base.code, ...partners.map((p) => p.code)]);
        const nextSource = validCodes.has(draft.sourceCode)
          ? draft.sourceCode
          : "";
        const nextTarget = validCodes.has(draft.targetCode)
          ? draft.targetCode
          : "";

        setSourceCode(nextSource);
        setTargetCode(nextTarget);
        setAmountSide(draft.amountSide === "want" ? "want" : "have");
        setAmount(
          draft.amount
            ? formatEditableDecimalForLocale(draft.amount, locale)
            : ""
        );
        setAmountClearedNotice(Boolean(draft.amountClearedNotice));
        setErrorCode(draft.errorCode ?? null);
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep in-progress entries in RAM only (flushed solely on language switch click)
  useEffect(() => {
    if (
      sourceCode ||
      targetCode ||
      amount ||
      amountSide !== "have" ||
      errorCode ||
      amountClearedNotice
    ) {
      setFormDraft<HomepageExchangeDraft>("homepage-exchange", {
        sourceCode,
        targetCode,
        amountSide,
        amount,
        amountClearedNotice,
        errorCode,
      });
    } else {
      clearFormDraft("homepage-exchange");
    }
  }, [sourceCode, targetCode, amountSide, amount, amountClearedNotice, errorCode]);

  const paused = !loadError && localizedPartners.length === 0;
  const allOptions = [localizedBase, ...localizedPartners];

  // When one side is RMB, the other side offers partner currencies so RMB<->RMB cannot be chosen.
  const sourceOptions =
    targetCode === localizedBase.code ? localizedPartners : allOptions;
  const targetOptions =
    sourceCode === localizedBase.code ? localizedPartners : allOptions;

  const selectedSource = allOptions.find((c) => c.code === sourceCode) ?? null;
  const selectedTarget = allOptions.find((c) => c.code === targetCode) ?? null;
  const canSwap = Boolean(
    selectedSource && selectedTarget && sourceCode !== targetCode
  );

  const activeCurrency =
    amountSide === "have" ? selectedSource : selectedTarget;
  const activeShortLabel = activeCurrency?.shortLabel ?? "";

  const errorField: "source" | "target" | "amount" | null =
    errorCode === "selectSource"
      ? "source"
      : errorCode === "selectTarget"
        ? "target"
        : errorCode === "invalidAmount"
          ? "amount"
          : null;
  const errorMessage = errorCode ? t.errors[errorCode] : null;

  async function handleRetry() {
    setRetrying(true);
    try {
      const res = await fetch("/api/exchange/currencies", {
        cache: "no-store",
        headers: { "x-cnp-locale": locale },
      });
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
      nextTarget = targetCode === localizedBase.code ? targetCode : "";
    } else if (nextSource === localizedBase.code) {
      nextTarget = localizedPartners.some((p) => p.code === targetCode)
        ? targetCode
        : "";
    } else if (localizedPartners.some((p) => p.code === nextSource)) {
      nextTarget = localizedBase.code;
    }

    applyAmountPreservation({
      nextSource,
      nextTarget,
      nextSide: amountSide,
    });
    setSourceCode(nextSource);
    setTargetCode(nextTarget);
    setErrorCode(null);
  }

  function handleTargetChange(nextTarget: string) {
    const nextSource = computeSourceOnTargetChange(
      nextTarget,
      sourceCode,
      localizedPartners
    );
    applyAmountPreservation({
      nextSource,
      nextTarget,
      nextSide: amountSide,
    });
    setSourceCode(nextSource);
    setTargetCode(nextTarget);
    setErrorCode(null);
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
    setErrorCode(null);
  }

  function handleAmountSideChange(nextSide: ExchangeAmountSide) {
    if (nextSide === amountSide) return;
    applyAmountPreservation({
      nextSource: sourceCode,
      nextTarget: targetCode,
      nextSide,
    });
    setAmountSide(nextSide);
    setErrorCode(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loadError || paused) return;

    const rawTrimmed = amount.trim();
    const exchangeBaseHref = localizePublicPath("/currency-exchange", locale);

    // Direct entry to guest exchange page if visitor has not entered anything yet
    if (!sourceCode && !targetCode && !rawTrimmed) {
      clearFormDraft("homepage-exchange");
      router.push(exchangeBaseHref);
      return;
    }

    if (!sourceCode) {
      setErrorCode("selectSource");
      sourceRef.current?.focus();
      return;
    }

    if (!targetCode) {
      setErrorCode("selectTarget");
      targetRef.current?.focus();
      return;
    }

    const cleanedAmount = sanitizePositiveAmountQuery(rawTrimmed);
    if (rawTrimmed !== "" && !cleanedAmount) {
      setErrorCode("invalidAmount");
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

    clearFormDraft("homepage-exchange");
    router.push(`${exchangeBaseHref}?${params.toString()}`);
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-[0_14px_34px_-14px_rgba(20,45,59,0.18)]">
        <AlertBanner
          tone="error"
          title={t.loadErrorTitle}
          action={
            <button
              type="button"
              onClick={handleRetry}
              disabled={retrying}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              {retrying ? t.loadingRetry : t.retry}
            </button>
          }
        >
          {t.loadErrorBody}
        </AlertBanner>
      </div>
    );
  }

  if (paused) {
    return (
      <div className="rounded-2xl border border-border bg-surface px-6 py-5 text-center shadow-[0_14px_34px_-14px_rgba(20,45,59,0.16)]">
        <p role="status" className="text-base font-medium text-ink">
          {t.pausedHeading}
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
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-1.5 border-b border-border pb-3.5 sm:gap-2 lg:flex lg:flex-[1.55] lg:items-center lg:gap-0 lg:border-b-0 lg:pb-0">
          {/* Segment 1: I have */}
          <div className="min-w-0 flex-1 lg:px-2.5">
            <label
              htmlFor={sourceId}
              className="block text-xs font-semibold leading-snug text-ink sm:text-[13px]"
            >
              {t.iHave}
            </label>
            <div
              className={`relative mt-1 flex min-h-[38px] items-center rounded-md transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
                errorField === "source" ? "ring-1 ring-danger-text" : ""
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
                  <span className="truncate text-[12px] text-ink-subtle min-[390px]:text-[13px] sm:text-[15px]">
                    {t.selectCurrency}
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
                aria-invalid={errorField === "source"}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              >
                <option value="">{t.selectCurrency}</option>
                {sourceOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.displayLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Swap button */}
          <div className="flex shrink-0 items-center justify-center pb-0.5 lg:px-1.5 lg:pb-0">
            <button
              type="button"
              onClick={handleSwap}
              disabled={!canSwap}
              aria-label={t.swapAriaLabel}
              title={canSwap ? t.swapAriaLabel : t.swapDisabledTitle}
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
          <div className="min-w-0 flex-1 lg:px-2.5">
            <label
              htmlFor={targetId}
              className="block text-xs font-semibold leading-snug text-ink sm:text-[13px]"
            >
              {t.iWant}
            </label>
            <div
              className={`relative mt-1 flex min-h-[38px] items-center rounded-md transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
                errorField === "target" ? "ring-1 ring-danger-text" : ""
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
                  <span className="truncate text-[12px] text-ink-subtle min-[390px]:text-[13px] sm:text-[15px]">
                    {t.selectCurrency}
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
                aria-invalid={errorField === "target"}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              >
                <option value="">{t.selectCurrency}</option>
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
        <div className="min-w-0 border-b border-border py-3.5 lg:flex-[1.05] lg:border-b-0 lg:px-2.5 lg:py-0">
          <div className="relative inline-flex max-w-full items-center rounded-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus">
            <label htmlFor={amountModeId} className="sr-only">
              {t.amountModeAriaLabel}
            </label>
            <span
              aria-hidden="true"
              className="pointer-events-none inline-flex max-w-full items-center gap-1 text-xs font-semibold leading-snug text-ink sm:text-[13px]"
            >
              <span className="truncate">
                {amountSide === "have" ? t.amountIHave : t.amountIWant}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink" />
            </span>
            <select
              id={amountModeId}
              value={amountSide}
              onChange={(e) =>
                handleAmountSideChange(e.target.value as ExchangeAmountSide)
              }
              aria-label={t.amountModeAriaLabel}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              <option value="have">{t.amountIHave}</option>
              <option value="want">{t.amountIWant}</option>
            </select>
          </div>

          <div
            className={`mt-1 flex min-h-[38px] w-full min-w-0 items-center gap-2 rounded-md has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
              errorField === "amount" ? "ring-1 ring-danger-text" : ""
            }`}
          >
            <label htmlFor={amountId} className="sr-only">
              {amountSide === "have" ? t.amountIHave : t.amountIWant}
              {activeShortLabel ? ` (${activeShortLabel})` : ""}
            </label>
            <input
              ref={amountRef}
              id={amountId}
              type="text"
              inputMode="decimal"
              size={1}
              value={amount}
              placeholder={t.enterAmountPlaceholder}
              onChange={(e) => {
                setAmount(e.target.value);
                if (amountClearedNotice) setAmountClearedNotice(false);
                if (errorCode === "invalidAmount") setErrorCode(null);
              }}
              aria-invalid={errorField === "amount"}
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
          className="hidden h-10 w-px shrink-0 bg-border lg:mx-2.5 lg:block"
        />

        {/* Row 3 (mobile) / Segment 4 (desktop): Burnt orange CTA */}
        <div className="pt-3.5 lg:shrink-0 lg:pl-1 lg:pt-0">
          <button
            type="submit"
            className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-xl bg-accent px-5 py-3 text-sm font-semibold whitespace-nowrap text-white transition-colors duration-150 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:text-[15px] lg:w-auto"
          >
            {t.cta}
          </button>
        </div>
      </form>

      {/* Inline validation error or amount-cleared notice cleanly below the bar */}
      {errorMessage ? (
        <p
          role="alert"
          className="mt-2.5 text-center text-xs font-medium text-danger-text"
        >
          {errorMessage}
        </p>
      ) : amountClearedNotice ? (
        <p
          role="status"
          className="mt-2.5 text-center text-xs font-medium text-accent"
        >
          {t.amountClearedNotice}
        </p>
      ) : null}
    </div>
  );
}
