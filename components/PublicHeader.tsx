"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";

export interface PublicHeaderProps {
  workspaceHref?: string | null;
  workspaceLabel?: string | null;
}

const PUBLIC_NAV_ITEMS = [
  { href: "/send-an-item", label: "Send an item" },
  { href: "/for-travelers", label: "For travelers" },
  { href: "/currency-exchange", label: "Exchange RMB" },
] as const;

export function PublicHeader({
  workspaceHref,
  workspaceLabel,
}: PublicHeaderProps) {
  const pathname = usePathname();
  const [menuOpenAtPath, setMenuOpenAtPath] = useState<string | null>(null);
  const menuOpen = menuOpenAtPath === pathname;
  const mobileNavId = useId();
  const menuToggleRef = useRef<HTMLButtonElement>(null);

  const accountHref = workspaceHref ?? "/auth/sign-in";
  const accountLabel = workspaceLabel ?? "Sign in";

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
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-5 py-3.5 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <BrandLogo size="lg" priority />
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 text-sm font-medium text-ink md:flex lg:gap-7"
        >
          {PUBLIC_NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-sm py-1.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus ${
                  active
                    ? "text-accent underline decoration-2 underline-offset-8"
                    : "text-ink hover:text-accent"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <Link
            href={accountHref}
            className="inline-flex min-h-[44px] items-center rounded-md border border-navy bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-navy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {accountLabel}
          </Link>
        </nav>

        {/* Mobile controls: 44px touch targets fitting cleanly down to 360px */}
        <div className="flex shrink-0 items-center gap-2 md:hidden">
          <Link
            href={accountHref}
            className="inline-flex min-h-[44px] items-center rounded-md border border-navy bg-surface px-3 py-2 text-xs font-semibold text-ink transition-colors duration-150 hover:bg-navy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:px-3.5 sm:text-sm"
          >
            {accountLabel}
          </Link>
          <button
            ref={menuToggleRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls={mobileNavId}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() =>
              setMenuOpenAtPath((prev) =>
                prev === pathname ? null : pathname
              )
            }
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-strong bg-surface text-ink transition-colors duration-150 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
          aria-label="Mobile navigation"
          className="border-t border-border bg-surface px-5 py-3 md:hidden"
        >
          <div className="mx-auto flex max-w-[1200px] flex-col gap-1 text-sm font-medium text-ink">
            {PUBLIC_NAV_ITEMS.map((item) => {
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
