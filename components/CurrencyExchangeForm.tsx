"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CallingCodePicker } from "@/components/CallingCodePicker";
import {
  AlertBanner,
  buttonClass,
  fieldClass,
  FieldError,
} from "@/components/ui/primitives";
import {
  BASE_RMB_OPTION,
  computeTargetOnSourceChange,
  getTargetCurrencyOptions,
  resolveExchangeShortcutParams,
  shouldClearAmountOnCurrencyChange,
  shouldClearAmountOnInputChange,
  type ExchangeAmountSide,
  type ExchangeCurrencyOption,
} from "@/lib/domain/exchange-helpers";
import {
  createIdempotencyKey,
  formatExchangeSideSummary,
} from "@/lib/domain/format";
import { currencyExchangeCreateSchema } from "@/lib/validation/schemas";

export {
  BASE_RMB_OPTION,
  computeTargetOnSourceChange,
  getTargetCurrencyOptions,
  resolveExchangeShortcutParams,
  shouldClearAmountOnCurrencyChange,
  shouldClearAmountOnInputChange,
  type ExchangeAmountSide,
  type ExchangeCurrencyOption,
};

export function resolveActiveAmountCurrency(params: {
  sourceCode: string;
  targetCode: string;
  amountSide: ExchangeAmountSide;
  base: ExchangeCurrencyOption;
  partners: ExchangeCurrencyOption[];
}): ExchangeCurrencyOption | null {
  const all = [params.base, ...params.partners];
  const activeCode =
    params.amountSide === "have" ? params.sourceCode : params.targetCode;
  if (!activeCode) return null;
  return all.find((c) => c.code === activeCode) ?? null;
}

interface ExchangeConfirmation {
  referenceCode: string;
  sourceCurrencyCode: string;
  sourceCurrencyLabel: string;
  sourceShortLabel: string;
  targetCurrencyCode: string;
  targetCurrencyLabel: string;
  targetShortLabel: string;
  amountOffered: string;
  amountSide: ExchangeAmountSide;
  amountCurrencyCode: string;
  amountShortLabel: string;
}

export function CurrencyExchangeForm({
  baseCurrency = BASE_RMB_OPTION,
  partnerCurrencies: initialPartners = [],
  initialLoadError = false,
  rawShortcutParams,
  initialSourceCode = "",
  initialTargetCode = "",
  initialAmountSide = "have",
  initialAmount = "",
  focusAmountOnMount = false,
  focusFieldOnMount = null,
  initialNotice: initialNoticeProp = null,
}: {
  baseCurrency?: ExchangeCurrencyOption;
  partnerCurrencies?: ExchangeCurrencyOption[];
  initialLoadError?: boolean;
  rawShortcutParams?: {
    from?: string;
    to?: string;
    side?: string;
    amount?: string;
  };
  initialSourceCode?: string;
  initialTargetCode?: string;
  initialAmountSide?: ExchangeAmountSide;
  initialAmount?: string;
  focusAmountOnMount?: boolean;
  focusFieldOnMount?: "source" | "target" | "amount" | null;
  initialNotice?: string | null;
}) {
  const [base, setBase] = useState<ExchangeCurrencyOption>(baseCurrency);
  const [partners, setPartners] =
    useState<ExchangeCurrencyOption[]>(initialPartners);
  const [loadError, setLoadError] = useState<boolean>(initialLoadError);
  const [retrying, setRetrying] = useState(false);

  const unavailable = !loadError && partners.length === 0;
  const controlsDisabled = loadError || unavailable;
  const sourceOptions = controlsDisabled ? [] : [base, ...partners];

  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    createIdempotencyKey()
  );

  const [sourceCurrencyCode, setSourceCurrencyCode] =
    useState(initialSourceCode);
  const [targetCurrencyCode, setTargetCurrencyCode] =
    useState(initialTargetCode);
  const [amountSide, setAmountSide] =
    useState<ExchangeAmountSide>(initialAmountSide);
  const [amountOffered, setAmountOffered] = useState(initialAmount);
  const [amountClearedPrompt, setAmountClearedPrompt] = useState(false);
  const [notice, setNotice] = useState<string | null>(initialNoticeProp);

  const [wechatId, setWechatId] = useState("");
  const [whatsappCode, setWhatsappCode] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [phoneSameAsWhatsapp, setPhoneSameAsWhatsapp] = useState(true);
  const [phoneCode, setPhoneCode] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<ExchangeConfirmation | null>(
    null
  );

  const sourceSelectRef = useRef<HTMLSelectElement>(null);
  const targetSelectRef = useRef<HTMLSelectElement>(null);
  const amountInputRef = useRef<HTMLInputElement>(null);
  const wechatInputRef = useRef<HTMLInputElement>(null);
  const waNumberInputRef = useRef<HTMLInputElement>(null);
  const phoneNumberInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (controlsDisabled) return;
    const focusTarget =
      focusFieldOnMount ??
      (focusAmountOnMount && initialSourceCode && initialTargetCode
        ? "amount"
        : null);
    if (focusTarget === "source") {
      sourceSelectRef.current?.focus();
    } else if (focusTarget === "target") {
      targetSelectRef.current?.focus();
    } else if (focusTarget === "amount") {
      amountInputRef.current?.focus();
    }
  }, [
    focusFieldOnMount,
    focusAmountOnMount,
    controlsDisabled,
    initialSourceCode,
    initialTargetCode,
  ]);

  const sourceId = useId();
  const targetId = useId();
  const amountId = useId();
  const wechatIdInput = useId();
  const waCodeId = useId();
  const waNumId = useId();
  const phoneSameId = useId();
  const phoneCodeId = useId();
  const phoneNumId = useId();

  const allOptions = [base, ...partners];
  const selectedSource = allOptions.find((c) => c.code === sourceCurrencyCode);
  const selectedTarget = allOptions.find((c) => c.code === targetCurrencyCode);
  const activeAmountCurrency = resolveActiveAmountCurrency({
    sourceCode: sourceCurrencyCode,
    targetCode: targetCurrencyCode,
    amountSide,
    base,
    partners,
  });
  const sourceShortLabel = selectedSource?.shortLabel ?? "";
  const targetShortLabel = selectedTarget?.shortLabel ?? "";
  const amountUnitLabel = activeAmountCurrency?.shortLabel ?? "";

  const haveOptionLabel = sourceShortLabel
    ? `Amount I have (${sourceShortLabel})`
    : "Amount I have";
  const wantOptionLabel = targetShortLabel
    ? `Amount I want (${targetShortLabel})`
    : "Amount I want";
  const activeAmountLabel =
    amountSide === "have" ? haveOptionLabel : wantOptionLabel;

  const baseTargetOptions = getTargetCurrencyOptions(
    sourceCurrencyCode,
    base,
    partners
  );
  // Retain visible RMB in "I want" if a carried partner source was disabled
  const targetOptions =
    !sourceCurrencyCode && targetCurrencyCode === base.code
      ? [base]
      : baseTargetOptions;

  const targetLockedToRmb =
    (Boolean(sourceCurrencyCode) && sourceCurrencyCode !== base.code) ||
    (!sourceCurrencyCode && targetCurrencyCode === base.code);

  async function handleRetryLoad() {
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
      const nextBase = data.base ?? BASE_RMB_OPTION;
      const nextPartners = data.partners ?? [];
      setBase(nextBase);
      setPartners(nextPartners);
      setLoadError(false);

      if (rawShortcutParams && nextPartners.length > 0) {
        const resolved = resolveExchangeShortcutParams({
          ...rawShortcutParams,
          base: nextBase,
          partners: nextPartners,
        });
        setSourceCurrencyCode(resolved.initialSourceCode);
        setTargetCurrencyCode(resolved.initialTargetCode);
        setAmountSide(resolved.initialAmountSide);
        setAmountOffered(resolved.initialAmount);
        setNotice(resolved.initialNotice);
      }
    } catch {
      setLoadError(true);
    } finally {
      setRetrying(false);
    }
  }

  function clearAmountIfNeeded(next: {
    nextSource: string;
    nextTarget: string;
    nextSide: ExchangeAmountSide;
  }) {
    const prevActiveCode =
      amountSide === "have" ? sourceCurrencyCode : targetCurrencyCode;
    const nextActiveCode =
      next.nextSide === "have" ? next.nextSource : next.nextTarget;

    if (
      shouldClearAmountOnInputChange({
        prevCurrencyCode: prevActiveCode,
        nextCurrencyCode: nextActiveCode,
        prevSide: amountSide,
        nextSide: next.nextSide,
      })
    ) {
      if (amountOffered.trim() !== "") {
        setAmountOffered("");
        setAmountClearedPrompt(true);
      }
    }
  }

  function handleSourceChange(nextSource: string) {
    const nextTarget = computeTargetOnSourceChange(
      nextSource,
      targetCurrencyCode,
      partners,
      sourceCurrencyCode
    );
    clearAmountIfNeeded({
      nextSource,
      nextTarget,
      nextSide: amountSide,
    });
    setSourceCurrencyCode(nextSource);
    setTargetCurrencyCode(nextTarget);
    if (notice && nextSource && nextTarget) setNotice(null);
    setErrors((prev) => ({
      ...prev,
      sourceCurrencyCode: "",
      targetCurrencyCode: "",
      amountOffered: "",
    }));
  }

  function handleTargetChange(nextTarget: string) {
    clearAmountIfNeeded({
      nextSource: sourceCurrencyCode,
      nextTarget,
      nextSide: amountSide,
    });
    setTargetCurrencyCode(nextTarget);
    if (notice && sourceCurrencyCode && nextTarget) setNotice(null);
    setErrors((prev) => ({
      ...prev,
      targetCurrencyCode: "",
      amountOffered: "",
    }));
  }

  function handleAmountSideChange(nextSide: ExchangeAmountSide) {
    if (nextSide === amountSide) return;
    clearAmountIfNeeded({
      nextSource: sourceCurrencyCode,
      nextTarget: targetCurrencyCode,
      nextSide,
    });
    setAmountSide(nextSide);
    setErrors((prev) => ({
      ...prev,
      amountSide: "",
      amountOffered: "",
    }));
  }

  function focusFirstInvalid(mapped: Record<string, string>) {
    if (mapped.sourceCurrencyCode) {
      sourceSelectRef.current?.focus();
    } else if (mapped.targetCurrencyCode) {
      targetSelectRef.current?.focus();
    } else if (mapped.amountOffered) {
      amountInputRef.current?.focus();
    } else if (mapped.wechatId) {
      wechatInputRef.current?.focus();
    } else if (mapped.whatsappNumber) {
      waNumberInputRef.current?.focus();
    } else if (mapped.phoneNumber) {
      phoneNumberInputRef.current?.focus();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || controlsDisabled) return;
    setServerError(null);
    setErrors({});

    const payload = {
      sourceCurrencyCode,
      targetCurrencyCode,
      amountSide,
      amountOffered,
      wechatId,
      whatsappCode,
      whatsappNumber,
      phoneSameAsWhatsapp,
      phoneCode: phoneSameAsWhatsapp ? whatsappCode : phoneCode,
      phoneNumber: phoneSameAsWhatsapp ? whatsappNumber : phoneNumber,
      idempotencyKey,
    };

    const parsed = currencyExchangeCreateSchema.safeParse(payload);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const mapped: Record<string, string> = {};
      for (const [key, list] of Object.entries(flat)) {
        if (list?.[0]) mapped[key] = list[0];
      }
      setErrors(mapped);
      focusFirstInvalid(mapped);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/currency-exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setServerError(
          body?.error || "Could not submit your currency exchange request."
        );
        if (body?.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [key, list] of Object.entries(
            body.fieldErrors as Record<string, string[]>
          )) {
            if (list?.[0]) mapped[key] = list[0];
          }
          setErrors(mapped);
          focusFirstInvalid(mapped);
        }
        return;
      }

      setConfirmation(body.confirmation);
    } catch {
      setServerError(
        "Network error while saving your request. Your entered values have been kept—please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    const summary = formatExchangeSideSummary(confirmation);
    return (
      <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight text-ink">
          Request received
        </h2>
        <p className="mt-2 text-base leading-7 text-ink">
          We’ll contact you privately with your quote.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-canvas px-4 py-3">
          <span className="tabular-nums rounded-md border border-ink/20 bg-surface px-2.5 py-1 font-mono text-base font-semibold text-ink">
            {confirmation.referenceCode}
          </span>
          <span className="tabular-nums text-sm font-semibold text-ink">
            {summary.headline}
          </span>
          <span className="rounded bg-info-bg px-2 py-0.5 text-xs font-medium text-info-text">
            {summary.directionLabel}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              setAmountSide("have");
              setAmountOffered("");
              setAmountClearedPrompt(false);
              setErrors({});
              setServerError(null);
              setIdempotencyKey(createIdempotencyKey());
            }}
            className={buttonClass({ variant: "primary", size: "md" })}
          >
            Submit another request
          </button>
          <Link
            href="/"
            className={buttonClass({ variant: "secondary", size: "md" })}
          >
            Back to homepage
          </Link>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <AlertBanner
          tone="error"
          title="We couldn’t load available currencies right now."
          action={
            <button
              type="button"
              onClick={handleRetryLoad}
              disabled={retrying}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              {retrying ? "Loading…" : "Try again"}
            </button>
          }
        >
          Your connection or our currency list didn’t respond. Try reloading the
          list below.
        </AlertBanner>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-xl border border-border bg-surface p-5 sm:p-8"
    >
      {unavailable ? (
        <AlertBanner tone="warning">
          Currency exchange requests are currently paused.
        </AlertBanner>
      ) : notice ? (
        <AlertBanner tone="warning">{notice}</AlertBanner>
      ) : null}

      {serverError ? <AlertBanner tone="error">{serverError}</AlertBanner> : null}

      {/* Currency details grouped cleanly */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label
              htmlFor={sourceId}
              className="block text-sm font-medium text-ink"
            >
              I have
            </label>
            <select
              ref={sourceSelectRef}
              id={sourceId}
              value={sourceCurrencyCode}
              onChange={(e) => handleSourceChange(e.target.value)}
              disabled={unavailable}
              required
              aria-invalid={Boolean(errors.sourceCurrencyCode)}
              className={`mt-1.5 ${fieldClass({ hasError: Boolean(errors.sourceCurrencyCode) })}`}
            >
              <option value="">
                {unavailable ? "Temporarily unavailable" : "Select currency…"}
              </option>
              {sourceOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.displayLabel}
                </option>
              ))}
            </select>
            <FieldError message={errors.sourceCurrencyCode} />
          </div>

          <div className="min-w-0">
            <label
              htmlFor={targetId}
              className="block text-sm font-medium text-ink"
            >
              I want
            </label>
            <select
              ref={targetSelectRef}
              id={targetId}
              value={targetCurrencyCode}
              onChange={(e) => handleTargetChange(e.target.value)}
              disabled={
                unavailable ||
                targetLockedToRmb ||
                (!sourceCurrencyCode && targetCurrencyCode !== base.code)
              }
              required
              aria-invalid={Boolean(errors.targetCurrencyCode)}
              className={`mt-1.5 ${fieldClass({ hasError: Boolean(errors.targetCurrencyCode) })}`}
            >
              {targetLockedToRmb ? null : (
                <option value="">
                  {!sourceCurrencyCode
                    ? "Select “I have” first"
                    : "Select currency to receive…"}
                </option>
              )}
              {targetOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.displayLabel}
                </option>
              ))}
            </select>
            {targetLockedToRmb ? (
              <p className="mt-1 text-xs text-ink-subtle">
                This exchange receives {base.displayLabel}.
              </p>
            ) : null}
            <FieldError message={errors.targetCurrencyCode} />
          </div>
        </div>

        <fieldset disabled={unavailable} className="space-y-2 pt-1">
          <legend className="block text-sm font-medium text-ink">
            Which amount do you know?
          </legend>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
            <label
              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-md border px-3.5 py-2 text-sm transition-colors duration-150 ${
                amountSide === "have"
                  ? "border-accent bg-accent-tint font-semibold text-ink"
                  : "border-border-strong bg-surface font-medium text-ink hover:bg-surface-subtle"
              } ${unavailable ? "cursor-not-allowed opacity-60" : ""}`}
            >
              <input
                type="radio"
                name="amountSide"
                value="have"
                checked={amountSide === "have"}
                onChange={() => handleAmountSideChange("have")}
                disabled={unavailable}
                className="h-4 w-4 accent-[#AC402A]"
              />
              <span>{haveOptionLabel}</span>
            </label>

            <label
              className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-md border px-3.5 py-2 text-sm transition-colors duration-150 ${
                amountSide === "want"
                  ? "border-accent bg-accent-tint font-semibold text-ink"
                  : "border-border-strong bg-surface font-medium text-ink hover:bg-surface-subtle"
              } ${unavailable ? "cursor-not-allowed opacity-60" : ""}`}
            >
              <input
                type="radio"
                name="amountSide"
                value="want"
                checked={amountSide === "want"}
                onChange={() => handleAmountSideChange("want")}
                disabled={unavailable}
                className="h-4 w-4 accent-[#AC402A]"
              />
              <span>{wantOptionLabel}</span>
            </label>
          </div>
        </fieldset>

        <div className="max-w-sm">
          <label
            htmlFor={amountId}
            className="block text-sm font-medium text-ink"
          >
            {activeAmountLabel}
          </label>
          <div
            className={`mt-1.5 flex overflow-hidden rounded-md border transition-colors duration-150 focus-within:border-focus focus-within:ring-1 focus-within:ring-focus ${
              errors.amountOffered ? "border-danger-text" : "border-border-strong"
            }`}
          >
            <input
              ref={amountInputRef}
              id={amountId}
              type="text"
              inputMode="decimal"
              size={1}
              value={amountOffered}
              onChange={(e) => {
                setAmountOffered(e.target.value);
                if (amountClearedPrompt) setAmountClearedPrompt(false);
                if (errors.amountOffered) {
                  setErrors((prev) => ({ ...prev, amountOffered: "" }));
                }
              }}
              disabled={unavailable}
              placeholder="Enter your amount"
              required
              aria-invalid={Boolean(errors.amountOffered)}
              className="tabular-nums min-h-[44px] block w-full min-w-0 bg-surface px-3 py-2 text-sm text-ink placeholder:text-[#7D8C95] focus:outline-none disabled:bg-neutral-bg"
            />
            {amountUnitLabel ? (
              <span className="inline-flex min-w-[3.5rem] shrink-0 items-center justify-center border-l border-border-strong bg-canvas px-3 text-sm font-semibold text-ink">
                {amountUnitLabel}
              </span>
            ) : null}
          </div>
          {amountClearedPrompt ? (
            <p role="status" className="mt-1.5 text-xs font-medium text-accent">
              Amount cleared—please enter the amount for this selection.
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-ink-subtle">
              {amountSide === "want"
                ? `Enter how much ${targetShortLabel || "you’d like"} to receive. We’ll message you privately with a rate.`
                : `Enter how much ${sourceShortLabel || "you have"} to exchange. We’ll message you privately with a rate.`}
            </p>
          )}
          <FieldError message={errors.amountOffered} />
        </div>
      </div>

      {/* Contact section */}
      <div className="space-y-4 border-t border-border pt-6">
        <h2 className="text-base font-semibold text-ink">
          How can we reach you?
        </h2>

        <div>
          <label
            htmlFor={wechatIdInput}
            className="block text-sm font-medium text-ink"
          >
            WeChat ID
          </label>
          <input
            ref={wechatInputRef}
            id={wechatIdInput}
            type="text"
            value={wechatId}
            onChange={(e) => {
              setWechatId(e.target.value);
              if (errors.wechatId) setErrors((p) => ({ ...p, wechatId: "" }));
            }}
            disabled={unavailable}
            placeholder="Your WeChat ID (no spaces)"
            required
            aria-invalid={Boolean(errors.wechatId)}
            className={`mt-1.5 ${fieldClass({ hasError: Boolean(errors.wechatId) })}`}
          />
          <FieldError message={errors.wechatId} />
        </div>

        <div>
          <label
            htmlFor={waNumId}
            className="block text-sm font-medium text-ink"
          >
            WhatsApp number
          </label>
          <div className="mt-1.5 flex gap-2">
            <CallingCodePicker
              id={waCodeId}
              label="WhatsApp calling code"
              value={whatsappCode}
              onChange={(code) => {
                setWhatsappCode(code);
                setErrors((prev) => ({ ...prev, whatsappCode: "" }));
              }}
              disabled={unavailable}
              required
              ariaInvalid={Boolean(errors.whatsappCode)}
            />
            <input
              ref={waNumberInputRef}
              id={waNumId}
              type="tel"
              inputMode="tel"
              value={whatsappNumber}
              onChange={(e) => {
                setWhatsappNumber(e.target.value);
                if (errors.whatsappNumber) {
                  setErrors((p) => ({ ...p, whatsappNumber: "" }));
                }
              }}
              disabled={unavailable}
              placeholder="Your WhatsApp number"
              required
              aria-invalid={Boolean(errors.whatsappNumber)}
              className={`flex-1 ${fieldClass({ hasError: Boolean(errors.whatsappNumber), tabular: true })}`}
            />
          </div>
          <p className="mt-1.5 text-xs text-ink-subtle">
            Select or type any country calling code.
          </p>
          <FieldError message={errors.whatsappCode} />
          <FieldError message={errors.whatsappNumber} />
        </div>

        <div>
          <label
            htmlFor={phoneSameId}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-medium text-ink"
          >
            <input
              id={phoneSameId}
              type="checkbox"
              checked={phoneSameAsWhatsapp}
              onChange={(e) => setPhoneSameAsWhatsapp(e.target.checked)}
              disabled={unavailable}
              className="h-4 w-4 rounded border-border-strong accent-[#AC402A]"
            />
            Use my WhatsApp number as my phone number.
          </label>
        </div>

        {!phoneSameAsWhatsapp ? (
          <div>
            <label
              htmlFor={phoneNumId}
              className="block text-sm font-medium text-ink"
            >
              Phone number
            </label>
            <div className="mt-1.5 flex gap-2">
              <CallingCodePicker
                id={phoneCodeId}
                label="Phone calling code"
                value={phoneCode}
                onChange={(code) => {
                  setPhoneCode(code);
                  setErrors((prev) => ({ ...prev, phoneCode: "" }));
                }}
                disabled={unavailable}
                required
                ariaInvalid={Boolean(errors.phoneCode)}
              />
              <input
                ref={phoneNumberInputRef}
                id={phoneNumId}
                type="tel"
                inputMode="tel"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  if (errors.phoneNumber) {
                    setErrors((p) => ({ ...p, phoneNumber: "" }));
                  }
                }}
                disabled={unavailable}
                placeholder="Your phone number"
                required
                aria-invalid={Boolean(errors.phoneNumber)}
                className={`flex-1 ${fieldClass({ hasError: Boolean(errors.phoneNumber), tabular: true })}`}
              />
            </div>
            <FieldError message={errors.phoneCode} />
            <FieldError message={errors.phoneNumber} />
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <Link
          href="/"
          className="text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Back to homepage
        </Link>
        <button
          type="submit"
          disabled={submitting || unavailable}
          className={buttonClass({ variant: "primary", size: "md" })}
        >
          {submitting ? "Sending request…" : "Request my quote"}
        </button>
      </div>
    </form>
  );
}
