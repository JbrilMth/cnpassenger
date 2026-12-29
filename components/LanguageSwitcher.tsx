"use client";

import { usePathname } from "next/navigation";
import {
  buildLocaleSwitchHref,
  DEFAULT_LOCALE,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
  type Locale,
} from "@/lib/i18n/config";
import { flushDraftsForLocaleSwitch } from "@/lib/i18n/form-draft-store";
import { getMessages } from "@/lib/i18n/messages";

export interface LanguageSwitcherProps {
  locale?: Locale;
  compact?: boolean;
}

function writeLocalePreferenceCookie(targetLocale: Locale): void {
  if (typeof document === "undefined") return;
  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `${LOCALE_COOKIE_NAME}=${targetLocale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secureFlag}`;
}

export function LanguageSwitcher({
  locale = DEFAULT_LOCALE,
  compact = false,
}: LanguageSwitcherProps) {
  const pathname = usePathname() || (locale === "fr" ? "/fr" : "/");
  const t = getMessages(locale).switcher;

  const enHref = buildLocaleSwitchHref({ pathname, targetLocale: "en" });
  const frHref = buildLocaleSwitchHref({ pathname, targetLocale: "fr" });

  function handleSelect(
    e: React.MouseEvent<HTMLAnchorElement>,
    targetLocale: Locale
  ) {
    // Allow standard modifier-key new-tab clicks to proceed naturally
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    writeLocalePreferenceCookie(targetLocale);

    if (targetLocale === locale) {
      return;
    }

    flushDraftsForLocaleSwitch();

    const targetHref = buildLocaleSwitchHref({
      pathname,
      search: typeof window !== "undefined" ? window.location.search : "",
      hash: typeof window !== "undefined" ? window.location.hash : "",
      targetLocale,
    });

    window.location.assign(targetHref);
  }

  const itemBase = compact
    ? "inline-flex min-h-[38px] min-w-[28px] items-center justify-center rounded px-1.5 text-[11px] font-semibold tracking-wide transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:min-h-[40px] sm:px-2 sm:text-xs"
    : "inline-flex min-h-[36px] min-w-[32px] items-center justify-center rounded px-2 text-xs font-semibold tracking-wide transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

  return (
    <div
      role="group"
      aria-label={t.groupLabel}
      className="inline-flex shrink-0 items-center rounded-md border border-border-strong bg-surface p-0.5 text-ink"
    >
      <a
        href={enHref}
        hrefLang="en"
        lang="en"
        aria-label={t.enLabel}
        aria-current={locale === "en" ? "true" : undefined}
        onClick={(e) => handleSelect(e, "en")}
        className={`${itemBase} ${
          locale === "en"
            ? "bg-navy text-white shadow-[0_1px_2px_rgba(20,45,59,0.16)]"
            : "text-ink-muted hover:text-accent"
        }`}
      >
        {t.enShort}
      </a>
      <span
        aria-hidden="true"
        className="select-none px-0.5 text-[10px] text-border-strong"
      >
        /
      </span>
      <a
        href={frHref}
        hrefLang="fr"
        lang="fr"
        aria-label={t.frLabel}
        aria-current={locale === "fr" ? "true" : undefined}
        onClick={(e) => handleSelect(e, "fr")}
        className={`${itemBase} ${
          locale === "fr"
            ? "bg-accent text-white shadow-[0_1px_2px_rgba(172,64,42,0.2)]"
            : "text-ink-muted hover:text-accent"
        }`}
      >
        {t.frShort}
      </a>
    </div>
  );
}
