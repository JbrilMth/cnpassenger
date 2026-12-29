"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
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
import { getMessages, type PublicMessages } from "@/lib/i18n/messages";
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

type ExchangeErrorKey = keyof PublicMessages["exchangePage"]["errors"];

interface ExchangeFormDraft {
  sourceCurrencyCode: string;
  targetCurrencyCode: string;
  amountSide: ExchangeAmountSide;
  amountOffered: string;
  amountClearedPrompt: boolean;
  wechatId: string;
  whatsappCode: string;
  whatsappNumber: string;
  phoneSameAsWhatsapp: boolean;
  phoneCode: string;
  phoneNumber: string;
  errorKeys: Record<string, ExchangeErrorKey>;
  serverErrorKey: ExchangeErrorKey | null;
}

/**
 * Maps internal validation messages to stable i18n error keys so visible errors
 * translate immediately whenever the visitor switches between EN and FR.
 */
function classifyExchangeFieldError(
  field: string,
  rawMessage: string
): ExchangeErrorKey | null {
  const lower = rawMessage.toLowerCase();
  if (field === "sourceCurrencyCode") return "selectSource";
  if (field === "targetCurrencyCode") return "selectTarget";
  if (field === "amountOffered") {
    if (lower.includes("greater than 0") || lower.includes("supérieur à 0")) {
      return "amountPositive";
    }
    return "invalidAmount";
  }
  if (field === "wechatId") {
    if (lower.includes("space") || lower.includes("espace")) {
      return "wechatNoSpaces";
    }
    if (lower.includes("64")) return "wechatTooLong";
    return "wechatRequired";
  }
  if (field === "whatsappCode") return "whatsappCodeInvalid";
  if (field === "whatsappNumber") return "whatsappNumberInvalid";
  if (field === "phoneCode") return "phoneCodeInvalid";
  if (field === "phoneNumber") return "phoneNumberInvalid";
  return null;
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
  locale = DEFAULT_LOCALE,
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
  locale?: Locale;
}) {
  const t = getMessages(locale).exchangePage;
  const navT = getMessages(locale).nav;
  const homeHref = localizePublicPath("/", locale);

  const [base, setBase] = useState<ExchangeCurrencyOption>(baseCurrency);
  const [partners, setPartners] =
    useState<ExchangeCurrencyOption[]>(initialPartners);
  const [loadError, setLoadError] = useState<boolean>(initialLoadError);
  const [retrying, setRetrying] = useState(false);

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

  const unavailable = !loadError && localizedPartners.length === 0;
  const controlsDisabled = loadError || unavailable;
  const sourceOptions = controlsDisabled
    ? []
    : [localizedBase, ...localizedPartners];

  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    createIdempotencyKey()
  );

  const [sourceCurrencyCode, setSourceCurrencyCode] =
    useState(initialSourceCode);
  const [targetCurrencyCode, setTargetCurrencyCode] =
    useState(initialTargetCode);
  const [amountSide, setAmountSide] =
    useState<ExchangeAmountSide>(initialAmountSide);
  const [amountOffered, setAmountOffered] = useState(() =>
    initialAmount ? formatEditableDecimalForLocale(initialAmount, locale) : ""
  );
  const [amountClearedPrompt, setAmountClearedPrompt] = useState(false);
  const [notice, setNotice] = useState<string | null>(initialNoticeProp);

  const [wechatId, setWechatId] = useState("");
  const [whatsappCode, setWhatsappCode] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [phoneSameAsWhatsapp, setPhoneSameAsWhatsapp] = useState(true);
  const [phoneCode, setPhoneCode] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [errorKeys, setErrorKeys] = useState<Record<string, ExchangeErrorKey>>(
    {}
  );
  const [rawFieldErrors, setRawFieldErrors] = useState<Record<string, string>>(
    {}
  );
  const [serverErrorKey, setServerErrorKey] =
    useState<ExchangeErrorKey | null>(null);
  const [serverErrorRaw, setServerErrorRaw] = useState<string | null>(null);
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

  // Restore any in-progress entries & validation errors cleanly after EN <-> FR switch
  useEffect(() => {
    return hydrateFormDraftOnMount<ExchangeFormDraft>(
      "currency-exchange",
      (draft) => {
        const validCodes = new Set([base.code, ...partners.map((p) => p.code)]);
        const nextSource = validCodes.has(draft.sourceCurrencyCode)
          ? draft.sourceCurrencyCode
          : initialSourceCode;
        const nextTarget = validCodes.has(draft.targetCurrencyCode)
          ? draft.targetCurrencyCode
          : initialTargetCode;

        setSourceCurrencyCode(nextSource);
        setTargetCurrencyCode(nextTarget);
        setAmountSide(draft.amountSide === "want" ? "want" : "have");
        setAmountOffered(
          draft.amountOffered
            ? formatEditableDecimalForLocale(draft.amountOffered, locale)
            : ""
        );
        setAmountClearedPrompt(Boolean(draft.amountClearedPrompt));
        setWechatId(draft.wechatId ?? "");
        setWhatsappCode(draft.whatsappCode ?? "");
        setWhatsappNumber(draft.whatsappNumber ?? "");
        setPhoneSameAsWhatsapp(Boolean(draft.phoneSameAsWhatsapp));
        setPhoneCode(draft.phoneCode ?? "");
        setPhoneNumber(draft.phoneNumber ?? "");
        setErrorKeys(draft.errorKeys ?? {});
        setServerErrorKey(draft.serverErrorKey ?? null);
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep draft strictly in JS RAM (never touches localStorage/sessionStorage until language switch click)
  useEffect(() => {
    if (confirmation) {
      clearFormDraft("currency-exchange");
      return;
    }

    const hasDraftContent =
      Boolean(sourceCurrencyCode) ||
      Boolean(targetCurrencyCode) ||
      Boolean(amountOffered) ||
      Boolean(wechatId) ||
      Boolean(whatsappCode) ||
      Boolean(whatsappNumber) ||
      Boolean(phoneCode) ||
      Boolean(phoneNumber) ||
      !phoneSameAsWhatsapp ||
      amountSide !== "have" ||
      Object.keys(errorKeys).length > 0 ||
      Boolean(serverErrorKey);

    if (hasDraftContent) {
      setFormDraft<ExchangeFormDraft>("currency-exchange", {
        sourceCurrencyCode,
        targetCurrencyCode,
        amountSide,
        amountOffered,
        amountClearedPrompt,
        wechatId,
        whatsappCode,
        whatsappNumber,
        phoneSameAsWhatsapp,
        phoneCode,
        phoneNumber,
        errorKeys,
        serverErrorKey,
      });
    } else {
      clearFormDraft("currency-exchange");
    }
  }, [
    confirmation,
    sourceCurrencyCode,
    targetCurrencyCode,
    amountSide,
    amountOffered,
    amountClearedPrompt,
    wechatId,
    whatsappCode,
    whatsappNumber,
    phoneSameAsWhatsapp,
    phoneCode,
    phoneNumber,
    errorKeys,
    serverErrorKey,
  ]);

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

  const allOptions = [localizedBase, ...localizedPartners];
  const selectedSource = allOptions.find((c) => c.code === sourceCurrencyCode);
  const selectedTarget = allOptions.find((c) => c.code === targetCurrencyCode);
  const activeAmountCurrency = resolveActiveAmountCurrency({
    sourceCode: sourceCurrencyCode,
    targetCode: targetCurrencyCode,
    amountSide,
    base: localizedBase,
    partners: localizedPartners,
  });
  const sourceShortLabel = selectedSource?.shortLabel ?? "";
  const targetShortLabel = selectedTarget?.shortLabel ?? "";
  const amountUnitLabel = activeAmountCurrency?.shortLabel ?? "";

  const haveOptionLabel = sourceShortLabel
    ? `${t.amountIHave} (${sourceShortLabel})`
    : t.amountIHave;
  const wantOptionLabel = targetShortLabel
    ? `${t.amountIWant} (${targetShortLabel})`
    : t.amountIWant;
  const activeAmountLabel =
    amountSide === "have" ? haveOptionLabel : wantOptionLabel;

  const baseTargetOptions = getTargetCurrencyOptions(
    sourceCurrencyCode,
    localizedBase,
    localizedPartners
  );
  // Retain visible RMB in "I want" if a carried partner source was disabled
  const targetOptions =
    !sourceCurrencyCode && targetCurrencyCode === localizedBase.code
      ? [localizedBase]
      : baseTargetOptions;

  const targetLockedToRmb =
    (Boolean(sourceCurrencyCode) && sourceCurrencyCode !== localizedBase.code) ||
    (!sourceCurrencyCode && targetCurrencyCode === localizedBase.code);

  function getFieldError(field: string): string | undefined {
    const key = errorKeys[field];
    if (key) return t.errors[key];
    return rawFieldErrors[field] || undefined;
  }

  function clearFieldError(...fields: string[]) {
    setErrorKeys((prev) => {
      const next = { ...prev };
      for (const f of fields) delete next[f];
      return next;
    });
    setRawFieldErrors((prev) => {
      const next = { ...prev };
      for (const f of fields) delete next[f];
      return next;
    });
  }

  const displayedServerError = serverErrorKey
    ? t.errors[serverErrorKey]
    : serverErrorRaw;

  async function handleRetryLoad() {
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
          locale,
        });
        setSourceCurrencyCode(resolved.initialSourceCode);
        setTargetCurrencyCode(resolved.initialTargetCode);
        setAmountSide(resolved.initialAmountSide);
        setAmountOffered(
          resolved.initialAmount
            ? formatEditableDecimalForLocale(resolved.initialAmount, locale)
            : ""
        );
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
      localizedPartners,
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
    clearFieldError("sourceCurrencyCode", "targetCurrencyCode", "amountOffered");
  }

  function handleTargetChange(nextTarget: string) {
    clearAmountIfNeeded({
      nextSource: sourceCurrencyCode,
      nextTarget,
      nextSide: amountSide,
    });
    setTargetCurrencyCode(nextTarget);
    if (notice && sourceCurrencyCode && nextTarget) setNotice(null);
    clearFieldError("targetCurrencyCode", "amountOffered");
  }

  function handleAmountSideChange(nextSide: ExchangeAmountSide) {
    if (nextSide === amountSide) return;
    clearAmountIfNeeded({
      nextSource: sourceCurrencyCode,
      nextTarget: targetCurrencyCode,
      nextSide,
    });
    setAmountSide(nextSide);
    clearFieldError("amountSide", "amountOffered");
  }

  function focusFirstInvalid(fields: Record<string, string>) {
    if (fields.sourceCurrencyCode) {
      sourceSelectRef.current?.focus();
    } else if (fields.targetCurrencyCode) {
      targetSelectRef.current?.focus();
    } else if (fields.amountOffered) {
      amountInputRef.current?.focus();
    } else if (fields.wechatId) {
      wechatInputRef.current?.focus();
    } else if (fields.whatsappNumber) {
      waNumberInputRef.current?.focus();
    } else if (fields.phoneNumber) {
      phoneNumberInputRef.current?.focus();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || controlsDisabled) return;
    setServerErrorKey(null);
    setServerErrorRaw(null);
    setErrorKeys({});
    setRawFieldErrors({});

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
      const nextKeys: Record<string, ExchangeErrorKey> = {};
      const nextRaw: Record<string, string> = {};
      const focusMap: Record<string, string> = {};
      for (const [key, list] of Object.entries(flat)) {
        if (!list?.[0]) continue;
        focusMap[key] = list[0];
        const classified = classifyExchangeFieldError(key, list[0]);
        if (classified) {
          nextKeys[key] = classified;
        } else {
          nextRaw[key] = list[0];
        }
      }
      setErrorKeys(nextKeys);
      setRawFieldErrors(nextRaw);
      focusFirstInvalid(focusMap);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/currency-exchange", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-cnp-locale": locale,
        },
        body: JSON.stringify(parsed.data),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 429) {
          setServerErrorKey("rateLimitError");
        } else if (body?.code === "IDEMPOTENCY_CONFLICT") {
          setServerErrorKey("idempotencyConflict");
        } else if (body?.code === "INVALID_CURRENCY_PAIR") {
          setServerErrorKey("invalidPair");
        } else if (body?.code === "INVALID_AMOUNT") {
          setServerErrorKey("invalidAmount");
        } else if (body?.error) {
          setServerErrorRaw(String(body.error));
        } else {
          setServerErrorKey("genericSubmitError");
        }

        if (body?.fieldErrors) {
          const nextKeys: Record<string, ExchangeErrorKey> = {};
          const nextRaw: Record<string, string> = {};
          const focusMap: Record<string, string> = {};
          for (const [key, list] of Object.entries(
            body.fieldErrors as Record<string, string[]>
          )) {
            if (!list?.[0]) continue;
            focusMap[key] = list[0];
            const classified = classifyExchangeFieldError(key, list[0]);
            if (classified) {
              nextKeys[key] = classified;
            } else {
              nextRaw[key] = list[0];
            }
          }
          setErrorKeys(nextKeys);
          setRawFieldErrors(nextRaw);
          focusFirstInvalid(focusMap);
        }
        return;
      }

      clearFormDraft("currency-exchange");
      setConfirmation(body.confirmation);
    } catch {
      setServerErrorKey("networkError");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    const summary = formatExchangeSideSummary({
      ...confirmation,
      locale,
    });
    return (
      <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight text-ink">
          {t.successHeading}
        </h2>
        <p className="mt-2 text-base leading-7 text-ink">{t.successBody}</p>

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
              setErrorKeys({});
              setRawFieldErrors({});
              setServerErrorKey(null);
              setServerErrorRaw(null);
              setIdempotencyKey(createIdempotencyKey());
            }}
            className={buttonClass({ variant: "primary", size: "md" })}
          >
            {t.submitAnotherButton}
          </button>
          <Link
            href={homeHref}
            className={buttonClass({ variant: "secondary", size: "md" })}
          >
            {navT.backToHomepage}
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
          title={t.loadErrorTitle}
          action={
            <button
              type="button"
              onClick={handleRetryLoad}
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

  const sourceError = getFieldError("sourceCurrencyCode");
  const targetError = getFieldError("targetCurrencyCode");
  const amountError = getFieldError("amountOffered");
  const wechatError = getFieldError("wechatId");
  const waCodeError = getFieldError("whatsappCode");
  const waNumberError = getFieldError("whatsappNumber");
  const phoneCodeError = getFieldError("phoneCode");
  const phoneNumberError = getFieldError("phoneNumber");

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6 rounded-xl border border-border bg-surface p-5 sm:p-8"
    >
      {unavailable ? (
        <AlertBanner tone="warning">{t.pausedBanner}</AlertBanner>
      ) : notice ? (
        <AlertBanner tone="warning">{notice}</AlertBanner>
      ) : null}

      {displayedServerError ? (
        <AlertBanner tone="error">{displayedServerError}</AlertBanner>
      ) : null}

      {/* Currency details grouped cleanly */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label
              htmlFor={sourceId}
              className="block text-sm font-medium text-ink"
            >
              {t.iHave}
            </label>
            <select
              ref={sourceSelectRef}
              id={sourceId}
              value={sourceCurrencyCode}
              onChange={(e) => handleSourceChange(e.target.value)}
              disabled={unavailable}
              required
              aria-invalid={Boolean(sourceError)}
              className={`mt-1.5 ${fieldClass({ hasError: Boolean(sourceError) })}`}
            >
              <option value="">
                {unavailable
                  ? t.temporarilyUnavailable
                  : t.selectCurrencyPlaceholder}
              </option>
              {sourceOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.displayLabel}
                </option>
              ))}
            </select>
            <FieldError message={sourceError} />
          </div>

          <div className="min-w-0">
            <label
              htmlFor={targetId}
              className="block text-sm font-medium text-ink"
            >
              {t.iWant}
            </label>
            <select
              ref={targetSelectRef}
              id={targetId}
              value={targetCurrencyCode}
              onChange={(e) => handleTargetChange(e.target.value)}
              disabled={
                unavailable ||
                targetLockedToRmb ||
                (!sourceCurrencyCode &&
                  targetCurrencyCode !== localizedBase.code)
              }
              required
              aria-invalid={Boolean(targetError)}
              className={`mt-1.5 ${fieldClass({ hasError: Boolean(targetError) })}`}
            >
              {targetLockedToRmb ? null : (
                <option value="">
                  {!sourceCurrencyCode
                    ? t.selectIHaveFirst
                    : t.selectTargetPlaceholder}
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
                {t.receivesBaseHelperTemplate.replace(
                  "{currency}",
                  localizedBase.displayLabel
                )}
              </p>
            ) : null}
            <FieldError message={targetError} />
          </div>
        </div>

        <fieldset disabled={unavailable} className="space-y-2 pt-1">
          <legend className="block text-sm font-medium text-ink">
            {t.whichAmountLegend}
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
              amountError ? "border-danger-text" : "border-border-strong"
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
                if (amountError) clearFieldError("amountOffered");
              }}
              disabled={unavailable}
              placeholder={t.enterAmountPlaceholder}
              required
              aria-invalid={Boolean(amountError)}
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
              {t.amountClearedPrompt}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-ink-subtle">
              {amountSide === "want"
                ? targetShortLabel
                  ? t.wantAmountHelperWithCode.replace("{code}", targetShortLabel)
                  : t.wantAmountHelperNoCode
                : sourceShortLabel
                  ? t.haveAmountHelperWithCode.replace("{code}", sourceShortLabel)
                  : t.haveAmountHelperNoCode}
            </p>
          )}
          <FieldError message={amountError} />
        </div>
      </div>

      {/* Contact section */}
      <div className="space-y-4 border-t border-border pt-6">
        <h2 className="text-base font-semibold text-ink">{t.contactHeading}</h2>

        <div>
          <label
            htmlFor={wechatIdInput}
            className="block text-sm font-medium text-ink"
          >
            {t.wechatLabel}
          </label>
          <input
            ref={wechatInputRef}
            id={wechatIdInput}
            type="text"
            value={wechatId}
            onChange={(e) => {
              setWechatId(e.target.value);
              if (wechatError) clearFieldError("wechatId");
            }}
            disabled={unavailable}
            placeholder={t.wechatPlaceholder}
            required
            aria-invalid={Boolean(wechatError)}
            className={`mt-1.5 ${fieldClass({ hasError: Boolean(wechatError) })}`}
          />
          <FieldError message={wechatError} />
        </div>

        <div>
          <label
            htmlFor={waNumId}
            className="block text-sm font-medium text-ink"
          >
            {t.whatsappLabel}
          </label>
          <div className="mt-1.5 flex gap-2">
            <CallingCodePicker
              id={waCodeId}
              label={t.whatsappCallingCodeLabel}
              value={whatsappCode}
              onChange={(code) => {
                setWhatsappCode(code);
                clearFieldError("whatsappCode");
              }}
              disabled={unavailable}
              required
              ariaInvalid={Boolean(waCodeError)}
              locale={locale}
            />
            <input
              ref={waNumberInputRef}
              id={waNumId}
              type="tel"
              inputMode="tel"
              value={whatsappNumber}
              onChange={(e) => {
                setWhatsappNumber(e.target.value);
                if (waNumberError) clearFieldError("whatsappNumber");
              }}
              disabled={unavailable}
              placeholder={t.whatsappPlaceholder}
              required
              aria-invalid={Boolean(waNumberError)}
              className={`flex-1 ${fieldClass({ hasError: Boolean(waNumberError), tabular: true })}`}
            />
          </div>
          <p className="mt-1.5 text-xs text-ink-subtle">
            {t.callingCodeHelper}
          </p>
          <FieldError message={waCodeError} />
          <FieldError message={waNumberError} />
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
            {t.phoneSameCheckbox}
          </label>
        </div>

        {!phoneSameAsWhatsapp ? (
          <div>
            <label
              htmlFor={phoneNumId}
              className="block text-sm font-medium text-ink"
            >
              {t.phoneLabel}
            </label>
            <div className="mt-1.5 flex gap-2">
              <CallingCodePicker
                id={phoneCodeId}
                label={t.phoneCallingCodeLabel}
                value={phoneCode}
                onChange={(code) => {
                  setPhoneCode(code);
                  clearFieldError("phoneCode");
                }}
                disabled={unavailable}
                required
                ariaInvalid={Boolean(phoneCodeError)}
                locale={locale}
              />
              <input
                ref={phoneNumberInputRef}
                id={phoneNumId}
                type="tel"
                inputMode="tel"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  if (phoneNumberError) clearFieldError("phoneNumber");
                }}
                disabled={unavailable}
                placeholder={t.phonePlaceholder}
                required
                aria-invalid={Boolean(phoneNumberError)}
                className={`flex-1 ${fieldClass({ hasError: Boolean(phoneNumberError), tabular: true })}`}
              />
            </div>
            <FieldError message={phoneCodeError} />
            <FieldError message={phoneNumberError} />
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <Link
          href={homeHref}
          className="text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {navT.backToHomepage}
        </Link>
        <button
          type="submit"
          disabled={submitting || unavailable}
          className={buttonClass({ variant: "primary", size: "md" })}
        >
          {submitting ? t.submittingButton : t.submitButton}
        </button>
      </div>
    </form>
  );
}
