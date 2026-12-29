export type ExchangeAmountSide = "have" | "want";

export interface ExchangeCurrencyOption {
  code: string;
  name: string;
  shortLabel: string;
  displayLabel: string;
}

export const BASE_RMB_OPTION: ExchangeCurrencyOption = {
  code: "CNY",
  name: "Chinese yuan",
  shortLabel: "RMB",
  displayLabel: "Chinese yuan (RMB)",
};

export function sanitizePositiveAmountQuery(raw?: string | null): string {
  const cleaned = raw?.replace(/,/g, "").trim() ?? "";
  if (!cleaned) return "";
  if (!/^\d{1,14}(\.\d{1,2})?$/.test(cleaned)) return "";
  const [whole, frac = ""] = cleaned.split(".");
  if (BigInt(whole) === BigInt(0) && BigInt(frac.padEnd(2, "0")) === BigInt(0)) {
    return "";
  }
  return cleaned;
}

export function shouldClearAmountOnCurrencyChange(
  prevCurrencyCode: string,
  nextCurrencyCode: string
): boolean {
  return Boolean(prevCurrencyCode) && prevCurrencyCode !== nextCurrencyCode;
}

export function shouldClearAmountOnInputChange(params: {
  prevCurrencyCode: string;
  nextCurrencyCode: string;
  prevSide: ExchangeAmountSide;
  nextSide: ExchangeAmountSide;
}): boolean {
  if (params.prevSide !== params.nextSide) return true;
  return shouldClearAmountOnCurrencyChange(
    params.prevCurrencyCode,
    params.nextCurrencyCode
  );
}

export function computeTargetOnSourceChange(
  newSourceCode: string,
  currentTargetCode: string,
  partners: ExchangeCurrencyOption[],
  previousSourceCode?: string
): string {
  if (!newSourceCode) return "";
  if (newSourceCode === "CNY") {
    if (partners.some((p) => p.code === currentTargetCode)) {
      return currentTargetCode;
    }
    if (
      previousSourceCode &&
      partners.some((p) => p.code === previousSourceCode)
    ) {
      return previousSourceCode;
    }
    return "";
  }
  const isValidPartner = partners.some((p) => p.code === newSourceCode);
  return isValidPartner ? "CNY" : "";
}

export function computeSourceOnTargetChange(
  newTargetCode: string,
  currentSourceCode: string,
  partners: ExchangeCurrencyOption[]
): string {
  if (!newTargetCode) return currentSourceCode;
  if (newTargetCode === "CNY") {
    return partners.some((p) => p.code === currentSourceCode)
      ? currentSourceCode
      : "";
  }
  const isValidPartner = partners.some((p) => p.code === newTargetCode);
  return isValidPartner ? "CNY" : "";
}

export function getTargetCurrencyOptions(
  sourceCode: string,
  base: ExchangeCurrencyOption,
  partners: ExchangeCurrencyOption[]
): ExchangeCurrencyOption[] {
  if (!sourceCode) return [];
  if (sourceCode === base.code) return partners;
  if (partners.some((p) => p.code === sourceCode)) return [base];
  return [];
}

export interface ResolvedExchangeShortcut {
  initialSourceCode: string;
  initialTargetCode: string;
  initialAmountSide: ExchangeAmountSide;
  initialAmount: string;
  focusAmountOnMount: boolean;
  focusFieldOnMount: "source" | "target" | "amount" | null;
  initialNotice: string | null;
}

export function resolveExchangeShortcutParams(params: {
  from?: string;
  to?: string;
  side?: string;
  amount?: string;
  base: ExchangeCurrencyOption;
  partners: ExchangeCurrencyOption[];
}): ResolvedExchangeShortcut {
  const rawFrom = params.from?.trim().toUpperCase() ?? "";
  const rawTo = params.to?.trim().toUpperCase() ?? "";
  const rawSide = params.side?.trim().toLowerCase() ?? "";
  const rawAmount = params.amount?.trim() ?? "";

  const hasAnyShortcutParam = Boolean(rawFrom || rawTo || rawSide || rawAmount);
  if (!hasAnyShortcutParam) {
    return {
      initialSourceCode: "",
      initialTargetCode: "",
      initialAmountSide: "have",
      initialAmount: "",
      focusAmountOnMount: false,
      focusFieldOnMount: null,
      initialNotice: null,
    };
  }

  if (params.partners.length === 0) {
    return {
      initialSourceCode: "",
      initialTargetCode: "",
      initialAmountSide: "have",
      initialAmount: "",
      focusAmountOnMount: false,
      focusFieldOnMount: null,
      initialNotice: null,
    };
  }

  const normalizeCode = (c: string) =>
    c === params.base.shortLabel.toUpperCase() ? params.base.code : c;
  const fromCode = normalizeCode(rawFrom);
  const toCode = normalizeCode(rawTo);

  const sideValid = rawSide === "" || rawSide === "have" || rawSide === "want";
  const resolvedSide: ExchangeAmountSide = rawSide === "want" ? "want" : "have";
  const sanitizedAmount = sanitizePositiveAmountQuery(params.amount);

  const fromIsBase = fromCode === params.base.code;
  const toIsBase = toCode === params.base.code;
  const fromIsEnabledPartner = params.partners.some((p) => p.code === fromCode);
  const toIsEnabledPartner = params.partners.some((p) => p.code === toCode);

  const pairValid =
    fromCode !== toCode &&
    ((fromIsBase && toIsEnabledPartner) || (toIsBase && fromIsEnabledPartner));

  if (sideValid && pairValid) {
    return {
      initialSourceCode: fromCode,
      initialTargetCode: toCode,
      initialAmountSide: resolvedSide,
      initialAmount: sanitizedAmount,
      focusAmountOnMount: sanitizedAmount === "",
      focusFieldOnMount: sanitizedAmount === "" ? "amount" : null,
      initialNotice: null,
    };
  }

  // Case 1: RMB -> unavailable/missing partner currency: retain RMB in "I have"
  if (fromIsBase && !toIsBase) {
    const keepAmount = sideValid && resolvedSide === "have" ? sanitizedAmount : "";
    const notice = toCode
      ? keepAmount
        ? `${toCode} is no longer available. We kept your Chinese yuan (RMB) amount—please select another currency for “I want”.`
        : `${toCode} is no longer available. Your Chinese yuan (RMB) selection was kept—please select another currency for “I want”.`
      : "Your Chinese yuan (RMB) selection was kept—please select a currency for “I want”.";

    return {
      initialSourceCode: params.base.code,
      initialTargetCode: "",
      initialAmountSide: sideValid ? resolvedSide : "have",
      initialAmount: keepAmount,
      focusAmountOnMount: false,
      focusFieldOnMount: "target",
      initialNotice: notice,
    };
  }

  // Case 2: unavailable/missing partner currency -> RMB: retain RMB in "I want"
  if (toIsBase && !fromIsBase) {
    const keepAmount = sideValid && resolvedSide === "want" ? sanitizedAmount : "";
    const notice = fromCode
      ? keepAmount
        ? `${fromCode} is no longer available. We kept your Chinese yuan (RMB) amount—please select another currency for “I have”.`
        : `${fromCode} is no longer available. Please select another available currency for “I have”.`
      : "Please select an available currency for “I have”.";

    return {
      initialSourceCode: "",
      initialTargetCode: params.base.code,
      initialAmountSide: sideValid ? resolvedSide : "have",
      initialAmount: keepAmount,
      focusAmountOnMount: false,
      focusFieldOnMount: "source",
      initialNotice: notice,
    };
  }

  // Case 3: Both partner currencies (or neither side valid with RMB)
  return {
    initialSourceCode: "",
    initialTargetCode: "",
    initialAmountSide: sideValid ? resolvedSide : "have",
    initialAmount: "",
    focusAmountOnMount: false,
    focusFieldOnMount: "source",
    initialNotice:
      fromIsEnabledPartner && toIsEnabledPartner
        ? "Every exchange pairs Chinese yuan (RMB) with one available currency. Please choose your currencies."
        : "Please choose an available currency paired with Chinese yuan (RMB).",
  };
}
