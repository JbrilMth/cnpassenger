import type { ExchangeCurrencyOption } from "@/lib/domain/exchange-helpers";

export const LOCALES = ["en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE_NAME = "cnp_locale";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export const PUBLIC_INDEXABLE_PATHS = [
  "/",
  "/send-an-item",
  "/for-travelers",
  "/currency-exchange",
  "/privacy",
] as const;

export const LOCALIZED_PUBLIC_AND_AUTH_EXACT_PATHS = new Set<string>([
  "/",
  "/send-an-item",
  "/for-travelers",
  "/currency-exchange",
  "/privacy",
  "/auth/sign-in",
  "/auth/register",
  "/onboarding",
  "/apply/customer",
  "/apply/traveler",
]);

/**
 * Only non-sensitive query parameters may be preserved when switching languages.
 * Personal contact details, addresses, emails, and OTPs must never be carried in URLs.
 */
const SAFE_SWITCH_QUERY_KEYS = new Set([
  "from",
  "to",
  "side",
  "amount",
  "role",
  "next",
  "error",
]);

export function isLocale(value?: string | null): value is Locale {
  return value === "en" || value === "fr";
}

export function getLocaleFromPathname(pathname?: string | null): Locale {
  if (!pathname) return DEFAULT_LOCALE;
  if (pathname === "/fr" || pathname.startsWith("/fr/")) {
    return "fr";
  }
  return "en";
}

export function stripLocalePrefix(pathname: string): string {
  if (!pathname) return "/";
  if (pathname === "/fr") return "/";
  if (pathname.startsWith("/fr/")) {
    return pathname.slice(3) || "/";
  }
  return pathname.startsWith("/") ? pathname : `/${pathname}`;
}

export function isLocalizablePublicPath(basePathname: string): boolean {
  const clean = stripLocalePrefix(basePathname.split(/[?#]/)[0] || "/");
  return LOCALIZED_PUBLIC_AND_AUTH_EXACT_PATHS.has(clean);
}

/**
 * Localizes a relative internal path for the given locale.
 * Only public pages and public auth/onboarding/apply entry routes have /fr equivalents;
 * signed-in private workspaces (/customer, /traveler, /profile) keep their canonical paths.
 */
export function localizePublicPath(path: string, locale: Locale): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;

  const hashIdx = path.indexOf("#");
  const withoutHash = hashIdx === -1 ? path : path.slice(0, hashIdx);
  const hash = hashIdx === -1 ? "" : path.slice(hashIdx);

  const queryIdx = withoutHash.indexOf("?");
  const rawPathname =
    queryIdx === -1 ? withoutHash : withoutHash.slice(0, queryIdx);
  const search = queryIdx === -1 ? "" : withoutHash.slice(queryIdx);

  const basePath = stripLocalePrefix(rawPathname);
  if (!isLocalizablePublicPath(basePath)) {
    return path;
  }

  if (locale === "fr") {
    const localizedPath = basePath === "/" ? "/fr" : `/fr${basePath}`;
    return `${localizedPath}${search}${hash}`;
  }

  return `${basePath}${search}${hash}`;
}

/**
 * Builds the equivalent target URL when a visitor explicitly switches between EN and FR.
 * Preserves relevant hash anchors and non-sensitive query params only.
 * Never knows about or produces private admin URLs.
 */
export function buildLocaleSwitchHref(params: {
  pathname: string;
  search?: string;
  hash?: string;
  targetLocale: Locale;
}): string {
  const basePath = stripLocalePrefix(params.pathname || "/");
  const targetBase = isLocalizablePublicPath(basePath) ? basePath : "/";
  const targetPath =
    params.targetLocale === "fr"
      ? targetBase === "/"
        ? "/fr"
        : `/fr${targetBase}`
      : targetBase;

  const rawSearch = params.search ?? "";
  const inputParams = new URLSearchParams(
    rawSearch.startsWith("?") ? rawSearch.slice(1) : rawSearch
  );
  const filteredParams = new URLSearchParams();

  for (const [key, value] of inputParams.entries()) {
    if (!SAFE_SWITCH_QUERY_KEYS.has(key)) continue;
    if (key === "amount") {
      const normalized = parseLocalizedPositiveDecimal(value);
      if (normalized) filteredParams.set("amount", normalized);
      continue;
    }
    if (key === "next") {
      // Only preserve safe relative in-app paths for customer/traveler/profile/onboarding
      if (
        value.startsWith("/") &&
        !value.startsWith("//") &&
        !value.includes("\\")
      ) {
        filteredParams.set("next", value);
      }
      continue;
    }
    filteredParams.set(key, value);
  }

  const qs = filteredParams.toString();
  const safeHash =
    params.hash && /^#[a-zA-Z0-9_-]+$/.test(params.hash) ? params.hash : "";

  return `${targetPath}${qs ? `?${qs}` : ""}${safeHash}`;
}

/**
 * Parses positive monetary decimal input in both English and French formats:
 * - French decimal comma: "125,50" -> "125.50", "125,5" -> "125.5", "1 250,50" -> "1250.50", "1.250,50" -> "1250.50"
 * - English decimal dot: "125.50" -> "125.50", "1,250.50" -> "1250.50", "7,000" -> "7000"
 * Returns "" for invalid, negative, zero, or >2-decimal inputs.
 */
export function parseLocalizedPositiveDecimal(raw?: string | null): string {
  if (raw === undefined || raw === null) return "";
  const compact = String(raw)
    .trim()
    .replace(/[\s\u00A0\u202F']/g, "");
  if (!compact || !/^[0-9.,]+$/.test(compact)) return "";

  const dotCount = (compact.match(/\./g) ?? []).length;
  const commaCount = (compact.match(/,/g) ?? []).length;

  let canonical = "";

  if (dotCount === 0 && commaCount === 0) {
    canonical = compact;
  } else if (commaCount === 0) {
    if (dotCount === 1 && /^\d{1,14}\.\d{1,2}$/.test(compact)) {
      canonical = compact;
    } else {
      return "";
    }
  } else if (dotCount === 0) {
    if (commaCount === 1) {
      if (/^\d{1,14},\d{1,2}$/.test(compact)) {
        canonical = compact.replace(",", ".");
      } else if (/^[1-9]\d{0,2},\d{3}$/.test(compact)) {
        canonical = compact.replace(",", "");
      } else {
        return "";
      }
    } else if (/^[1-9]\d{0,2}(,\d{3})+$/.test(compact)) {
      canonical = compact.replace(/,/g, "");
    } else {
      return "";
    }
  } else {
    const lastDot = compact.lastIndexOf(".");
    const lastComma = compact.lastIndexOf(",");
    if (lastDot > lastComma) {
      if (/^[1-9]\d{0,2}(,\d{3})+\.\d{1,2}$/.test(compact)) {
        canonical = compact.replace(/,/g, "");
      } else {
        return "";
      }
    } else {
      if (/^[1-9]\d{0,2}(\.\d{3})+,\d{1,2}$/.test(compact)) {
        canonical = compact.replace(/\./g, "").replace(",", ".");
      } else {
        return "";
      }
    }
  }

  if (!/^\d{1,14}(\.\d{1,2})?$/.test(canonical)) return "";
  const [wholeRaw, fracRaw = ""] = canonical.split(".");
  const whole = wholeRaw.replace(/^0+(?=\d)/, "");
  if (
    BigInt(whole) === BigInt(0) &&
    BigInt(fracRaw.padEnd(2, "0")) === BigInt(0)
  ) {
    return "";
  }
  return fracRaw ? `${whole}.${fracRaw}` : whole;
}

/**
 * Formats a canonical dot-decimal input string for editable display in the active locale.
 * Preserves the exact typed decimal precision (e.g. "125.50" -> "125,50" in FR, "125.50" in EN).
 */
export function formatEditableDecimalForLocale(
  rawOrCanonical: string,
  locale: Locale
): string {
  const canonical = parseLocalizedPositiveDecimal(rawOrCanonical);
  if (!canonical) return rawOrCanonical;
  return locale === "fr" ? canonical.replace(".", ",") : canonical;
}

/**
 * Formats an exact monetary decimal string with locale-appropriate grouping and decimal mark.
 * Preserves the currency short code (e.g. "RMB", "MAD") intact.
 */
export function formatLocalizedCurrencyAmount(
  amountStr: string,
  shortLabel: string,
  locale: Locale
): string {
  const canonical =
    parseLocalizedPositiveDecimal(amountStr) || amountStr.trim();
  const [wholeRaw, fracRaw = "00"] = canonical.split(".");
  const groupSep = locale === "fr" ? "\u202F" : ",";
  const decimalSep = locale === "fr" ? "," : ".";
  const wholeFormatted = wholeRaw.replace(/\B(?=(\d{3})+(?!\d))/g, groupSep);
  const trimmedFrac = fracRaw.replace(/0+$/, "");
  const formatted =
    trimmedFrac.length === 0
      ? wholeFormatted
      : `${wholeFormatted}${decimalSep}${trimmedFrac}`;
  return `${formatted} ${shortLabel}`;
}

export function formatLocalizedDate(
  isoDateOrDate: string | Date,
  locale: Locale
): string {
  const date =
    typeof isoDateOrDate === "string"
      ? new Date(
          /^\d{4}-\d{2}-\d{2}$/.test(isoDateOrDate)
            ? `${isoDateOrDate}T00:00:00Z`
            : isoDateOrDate
        )
      : isoDateOrDate;
  if (Number.isNaN(date.getTime())) {
    return String(isoDateOrDate);
  }
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

const regionDisplayCache = new Map<Locale, Intl.DisplayNames>();
const currencyDisplayCache = new Map<Locale, Intl.DisplayNames>();

function getRegionDisplayNames(locale: Locale): Intl.DisplayNames | null {
  try {
    let instance = regionDisplayCache.get(locale);
    if (!instance) {
      instance = new Intl.DisplayNames([locale === "fr" ? "fr-FR" : "en-US"], {
        type: "region",
      });
      regionDisplayCache.set(locale, instance);
    }
    return instance;
  } catch {
    return null;
  }
}

function getCurrencyDisplayNames(locale: Locale): Intl.DisplayNames | null {
  try {
    let instance = currencyDisplayCache.get(locale);
    if (!instance) {
      instance = new Intl.DisplayNames([locale === "fr" ? "fr-FR" : "en-US"], {
        type: "currency",
      });
      currencyDisplayCache.set(locale, instance);
    }
    return instance;
  } catch {
    return null;
  }
}

function capitalizeFirst(value: string, locale: Locale): string {
  if (!value) return value;
  const first = value.charAt(0).toLocaleUpperCase(locale === "fr" ? "fr-FR" : "en-US");
  return `${first}${value.slice(1)}`;
}

/**
 * Localizes a country name dynamically from its ISO-3166 alpha-2 code so newly
 * admin-enabled countries appear naturally in French or English.
 */
export function localizeCountryName(
  code: string,
  fallbackName: string,
  locale: Locale
): string {
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return fallbackName;

  if (locale === "en") {
    return fallbackName || getRegionDisplayNames("en")?.of(upper) || upper;
  }

  const localized = getRegionDisplayNames("fr")?.of(upper);
  if (localized && localized.toUpperCase() !== upper) {
    return capitalizeFirst(localized, "fr");
  }
  return fallbackName || upper;
}

/**
 * Localizes a currency's display name dynamically from its ISO-4217 code while
 * preserving stable short codes (RMB, MAD, EUR, etc.) intact.
 */
export function localizeCurrencyOption(
  option: ExchangeCurrencyOption,
  locale: Locale
): ExchangeCurrencyOption {
  const upper = option.code.trim().toUpperCase();
  const shortLabel = option.shortLabel || (upper === "CNY" ? "RMB" : upper);

  if (upper === "CNY") {
    const name = locale === "fr" ? "Yuan chinois" : "Chinese yuan";
    return {
      code: "CNY",
      name,
      shortLabel: "RMB",
      displayLabel: `${name} (RMB)`,
    };
  }

  if (locale === "en") {
    return {
      ...option,
      shortLabel,
      displayLabel: option.displayLabel || `${option.name} (${shortLabel})`,
    };
  }

  const intlName = getCurrencyDisplayNames("fr")?.of(upper);
  const localizedName =
    intlName && intlName.toUpperCase() !== upper
      ? capitalizeFirst(intlName, "fr")
      : option.name;

  return {
    code: upper,
    name: localizedName,
    shortLabel,
    displayLabel: `${localizedName} (${shortLabel})`,
  };
}

/**
 * Resolves the preferred locale for public/auth API error responses from explicit
 * header/body hint, cookie, or Accept-Language header. Defaults safely to "en".
 */
export function resolveLocaleFromRequest(request: Request): Locale {
  const explicit = request.headers.get("x-cnp-locale")?.trim().toLowerCase();
  if (isLocale(explicit)) return explicit;

  const cookieHeader = request.headers.get("cookie") ?? "";
  const match = cookieHeader.match(/(?:^|;\s*)cnp_locale=(en|fr)(?:;|$)/i);
  if (match && isLocale(match[1].toLowerCase())) {
    return match[1].toLowerCase() as Locale;
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refUrl = new URL(referer);
      if (refUrl.pathname === "/fr" || refUrl.pathname.startsWith("/fr/")) {
        return "fr";
      }
    } catch {
      // Ignore malformed referer
    }
  }

  const acceptLang = request.headers.get("accept-language")?.toLowerCase() ?? "";
  if (acceptLang.startsWith("fr")) {
    return "fr";
  }

  return DEFAULT_LOCALE;
}
