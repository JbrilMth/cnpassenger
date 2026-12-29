import {
  DEFAULT_LOCALE,
  parseLocalizedPositiveDecimal,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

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
  return parseLocalizedPositiveDecimal(raw);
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
  locale?: Locale;
}): ResolvedExchangeShortcut {
  const locale = params.locale ?? DEFAULT_LOCALE;
  const notices = getMessages(locale).exchangePage.shortcutNotices;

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
    const keepAmount =
      sideValid && resolvedSide === "have" ? sanitizedAmount : "";
    const notice = toCode
      ? (keepAmount
          ? notices.targetDisabledKeepRmb
          : notices.targetDisabledKeepSelection
        ).replace("{code}", toCode)
      : notices.targetMissingKeepRmb;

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
    const keepAmount =
      sideValid && resolvedSide === "want" ? sanitizedAmount : "";
    const notice = fromCode
      ? (keepAmount
          ? notices.sourceDisabledKeepRmb
          : notices.sourceDisabledSelectOther
        ).replace("{code}", fromCode)
      : notices.sourceMissing;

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
        ? notices.bothPartners
        : notices.chooseAvailablePair,
  };
}
