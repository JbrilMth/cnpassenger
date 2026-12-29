import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { PublicHeader } from "@/components/PublicHeader";
import { buttonClass } from "@/components/ui/primitives";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export function PublicNotFoundView({
  locale = DEFAULT_LOCALE,
}: {
  locale?: Locale;
}) {
  const t = getMessages(locale).errorsPage;
  const nav = getMessages(locale).nav;
  const homeHref = localizePublicPath("/", locale);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader locale={locale} />
      <main className="flex flex-1 items-center justify-center px-5 py-16 sm:px-6">
        <div className="w-full max-w-lg rounded-xl border border-border bg-surface p-7 text-center sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            404 · {t.notFoundEyebrow}
          </p>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {t.notFoundHeading}
          </h1>
          <p className="mt-3 text-base leading-7 text-ink-muted">
            {t.notFoundBody}
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href={homeHref}
              className={buttonClass({ variant: "primary", size: "md" })}
            >
              {t.backHome}
            </Link>
            <Link
              href={localizePublicPath("/send-an-item", locale)}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              {t.sendAnItem}
            </Link>
            <Link
              href={localizePublicPath("/currency-exchange", locale)}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              {t.exchangeRmb}
            </Link>
          </div>
        </div>
      </main>
      <footer className="border-t border-border bg-surface-subtle">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-6 px-5 py-8 sm:px-6 md:flex-row md:items-center lg:px-8">
          <BrandLogo href={homeHref} size="sm" />
          <nav
            aria-label={nav.footerLabel}
            className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm font-medium text-ink-muted sm:grid-cols-3"
          >
            <Link
              href={localizePublicPath("/send-an-item", locale)}
              className="hover:text-ink hover:underline"
            >
              {nav.sendAnItem}
            </Link>
            <Link
              href={localizePublicPath("/for-travelers", locale)}
              className="hover:text-ink hover:underline"
            >
              {nav.forTravelers}
            </Link>
            <Link
              href={localizePublicPath("/currency-exchange", locale)}
              className="hover:text-ink hover:underline"
            >
              {nav.exchangeRmb}
            </Link>
            <Link
              href={localizePublicPath("/auth/sign-in", locale)}
              className="hover:text-ink hover:underline"
            >
              {nav.signIn}
            </Link>
            <Link
              href={localizePublicPath("/privacy", locale)}
              className="hover:text-ink hover:underline"
            >
              {nav.privacyNotice}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
