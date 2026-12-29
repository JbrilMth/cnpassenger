"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export interface PublicHeaderProps {
  workspaceHref?: string | null;
  workspaceLabel?: string | null;
  locale?: Locale;
}

export function PublicHeader({
  workspaceHref,
  workspaceLabel,
  locale = DEFAULT_LOCALE,
}: PublicHeaderProps) {
  const pathname = usePathname();
  const [menuOpenAtPath, setMenuOpenAtPath] = useState<string | null>(null);
  const menuOpen = menuOpenAtPath === pathname;
  const mobileNavId = useId();
  const menuToggleRef = useRef<HTMLButtonElement>(null);

  const t = getMessages(locale).nav;
  const homeHref = localizePublicPath("/", locale);
  const navItems = [
    {
      href: localizePublicPath("/send-an-item", locale),
      label: t.sendAnItem,
    },
    {
      href: localizePublicPath("/for-travelers", locale),
      label: t.forTravelers,
    },
    {
      href: localizePublicPath("/currency-exchange", locale),
      label: t.exchangeRmb,
    },
  ] as const;

  const accountHref = workspaceHref
    ? localizePublicPath(workspaceHref, locale)
    : localizePublicPath("/auth/sign-in", locale);
  const accountLabel = workspaceLabel ?? t.signIn;

  useEffect(() => {
    if (!menuOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpenAtPath(null);
        menuToggleRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [menuOpen]);

  return (
    <header className="border-b border-border bg-canvas">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6 sm:py-3.5 lg:px-8">
        <Link
          href={homeHref}
          className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <BrandLogo
            size="lg"
            priority
            className="!w-[106px] min-[390px]:!w-[122px] sm:!w-[148px] md:!w-[184px]"
          />
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label={t.primaryLabel}
          className="hidden items-center gap-5 text-sm font-medium text-ink md:flex lg:gap-7"
        >
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-sm py-1.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus ${
                  active
                    ? "text-accent underline decoration-2 underline-offset-8"
                    : "text-ink hover:text-accent"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="flex items-center gap-3">
            <LanguageSwitcher locale={locale} />
            <Link
              href={accountHref}
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-md border border-navy bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-navy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {accountLabel}
            </Link>
          </div>
        </nav>

        {/* Mobile controls: EN/FR switcher, account button, and menu toggle cleanly fitting 360px+ */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 md:hidden">
          <LanguageSwitcher locale={locale} compact />
          <Link
            href={accountHref}
            className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-md border border-navy bg-surface px-2 py-1.5 text-[11px] font-semibold text-ink transition-colors duration-150 hover:bg-navy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus min-[390px]:px-2.5 min-[390px]:text-xs sm:min-h-[44px] sm:px-3.5 sm:text-sm"
          >
            {accountLabel}
          </Link>
          <button
            ref={menuToggleRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls={mobileNavId}
            aria-label={menuOpen ? t.closeMenu : t.openMenu}
            onClick={() =>
              setMenuOpenAtPath((prev) =>
                prev === pathname ? null : pathname
              )
            }
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-strong bg-surface text-ink transition-colors duration-150 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:h-11 sm:w-11"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id={mobileNavId}
          aria-label={t.mobileLabel}
          className="border-t border-border bg-surface px-5 py-3 md:hidden"
        >
          <div className="mx-auto flex max-w-[1200px] flex-col gap-1 text-sm font-medium text-ink">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpenAtPath(null)}
                  className={`flex min-h-[44px] items-center rounded-md px-3 py-2.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                    active
                      ? "bg-accent-tint font-semibold text-accent"
                      : "text-ink hover:bg-canvas"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href={accountHref}
              onClick={() => setMenuOpenAtPath(null)}
              className="mt-1 flex min-h-[44px] items-center rounded-md border border-border bg-canvas px-3 py-2.5 font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {accountLabel}
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
