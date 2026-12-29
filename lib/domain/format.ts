import {
  DEFAULT_LOCALE,
  formatLocalizedCurrencyAmount,
  parseLocalizedPositiveDecimal,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

/**
 * Exact two-decimal arithmetic using integer hundredths so weights and RMB prices
 * never drift from IEEE-754 binary floating-point rounding.
 */
export function parseDecimalToHundredths(value: string | number): number {
  const raw = typeof value === "number" ? value.toFixed(2) : String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new Error(`Invalid decimal value: ${value}`);
  }
  const [whole, frac = ""] = raw.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function hundredthsToDbString(hundredths: number): string {
  const sign = hundredths < 0 ? "-" : "";
  const abs = Math.abs(Math.round(hundredths));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `${sign}${whole}.${frac}`;
}

export function formatDecimalDisplay(value: string | number): string {
  const str = typeof value === "number" ? value.toFixed(2) : String(value).trim();
  if (!str) return "0";
  const num = Number(str);
  if (!Number.isFinite(num)) return str;
  // Strip trailing .00 or trailing 0 in decimals for clean tabular display, e.g. 20, 6.5, 6.25
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function formatRmb(value: string | number): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return `${value} RMB`;
  return `${num.toLocaleString("en-US", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })} RMB`;
}

export function multiplyWeightAndRateHundredths(
  weightHundredths: number,
  rateHundredths: number
): number {
  // weightHundredths * rateHundredths is in 10^-4 units; divide by 100 with standard half-up rounding
  return Math.round((weightHundredths * rateHundredths) / 100);
}

export function formatReference(
  prefix: "EWT" | "RD" | "SHP" | "FX",
  seqValue: number | string
): string {
  const num = Number(seqValue);
  return `${prefix}-${String(num).padStart(4, "0")}`;
}

/**
 * Normalizes a positive monetary decimal string (up to 14 integer digits, 2 decimal places)
 * without converting through IEEE-754 floating-point numbers.
 */
export function normalizeExactMonetaryDecimal(value: string | number): string {
  const rawInput = typeof value === "number" ? String(value) : String(value);
  const parsed = parseLocalizedPositiveDecimal(rawInput);
  if (!parsed) {
    // Distinguish zero from malformed inputs to keep validation messages clear
    const compact = rawInput.trim().replace(/[\s\u00A0\u202F']/g, "");
    if (/^0+([.,]0{1,2})?$/.test(compact)) {
      throw new Error("Amount must be greater than 0.");
    }
    throw new Error(
      "Amount must be a positive number with up to 2 decimal places."
    );
  }
  const [wholeRaw, fracRaw = ""] = parsed.split(".");
  const whole = wholeRaw.replace(/^0+(?=\d)/, "");
  const frac = fracRaw.padEnd(2, "0");
  return `${whole}.${frac}`;
}

export function formatExactCurrencyAmount(
  amountStr: string,
  shortLabel: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  return formatLocalizedCurrencyAmount(amountStr, shortLabel, locale);
}

export function formatExchangeSideSummary(params: {
  amountOffered: string;
  amountSide?: "have" | "want" | null;
  sourceShortLabel: string;
  targetShortLabel: string;
  amountShortLabel?: string | null;
  locale?: Locale;
}): {
  side: "have" | "want";
  amountShortLabel: string;
  formattedAmount: string;
  headline: string;
  directionLabel: string;
  amountSideLabel: string;
} {
  const locale = params.locale ?? DEFAULT_LOCALE;
  const copy = getMessages(locale).exchangePage;
  const side: "have" | "want" = params.amountSide === "want" ? "want" : "have";
  const amountShort =
    params.amountShortLabel ||
    (side === "have" ? params.sourceShortLabel : params.targetShortLabel);
  const formattedAmount = formatExactCurrencyAmount(
    params.amountOffered,
    amountShort,
    locale
  );
  const headline =
    side === "have"
      ? `${copy.summaryHasPrefix} ${formattedAmount} · ${copy.summaryWantsConnector} ${params.targetShortLabel}`
      : `${copy.summaryWantsPrefix} ${formattedAmount} · ${copy.summaryPaysInConnector} ${params.sourceShortLabel}`;
  const directionLabel = `${params.sourceShortLabel} → ${params.targetShortLabel}`;
  const amountSideLabel =
    side === "have"
      ? locale === "fr"
        ? `${copy.amountIHave} (${amountShort})`
        : `Amount you have (${amountShort})`
      : locale === "fr"
        ? `${copy.amountIWant} (${amountShort})`
        : `Amount you want (${amountShort})`;

  return {
    side,
    amountShortLabel: amountShort,
    formattedAmount,
    headline,
    directionLabel,
    amountSideLabel,
  };
}

export function formatWaitingTime(createdAt: Date | string, now = new Date()): string {
  const created = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  const diffMs = Math.max(0, now.getTime() - created.getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min waiting`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) {
    return remMins > 0 ? `${hours}h ${remMins}m waiting` : `${hours}h waiting`;
  }
  const days = Math.floor(hours / 24);
  return `${days}d waiting`;
}

export function normalizeCallingCode(code: string): string {
  const digits = code.replace(/[^\d]/g, "");
  return digits ? `+${digits}` : "";
}

export function normalizeLocalPhoneNumber(phone: string): string {
  return phone.replace(/[^\d]/g, "").replace(/^0+(?=\d{6,})/, "");
}

export function buildE164(code: string, localNumber: string): string {
  const normCode = normalizeCallingCode(code);
  const normLocal = normalizeLocalPhoneNumber(localNumber);
  if (!normCode || !normLocal) return "";
  return `${normCode}${normLocal}`;
}

export function buildWhatsAppLink(e164: string, prefillText?: string): string | null {
  const digits = e164.replace(/[^\d]/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  const base = `https://wa.me/${digits}`;
  if (!prefillText) return base;
  return `${base}?text=${encodeURIComponent(prefillText)}`;
}

export function getTodayLocalDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatRouteLabel(
  fromCity: string,
  fromCountry: string,
  toCity: string,
  toCountry: string
): string {
  return `${fromCity}, ${fromCountry} → ${toCity}, ${toCountry}`;
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
