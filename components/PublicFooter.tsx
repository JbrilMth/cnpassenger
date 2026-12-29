import Link from "next/link";
import { Suspense } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import {
  getAuthContext,
  getPublicHeaderStateFromContext,
} from "@/lib/auth/session";
import { getPublicSupportEmail } from "@/lib/config/site";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

async function FooterAccountLink({ locale }: { locale: Locale }) {
  const ctx = await getAuthContext();
  const state = getPublicHeaderStateFromContext(ctx);
  const t = getMessages(locale).nav;
  const href = state.workspaceHref
    ? localizePublicPath(state.workspaceHref, locale)
    : localizePublicPath("/auth/sign-in", locale);
  const label = state.workspaceHref ? t.myAccount : t.signIn;

  return (
    <Link
      href={href}
      className="hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      {label}
    </Link>
  );
}

export function PublicFooter({
  locale = DEFAULT_LOCALE,
}: {
  locale?: Locale;
}) {
  const supportEmail = getPublicSupportEmail();
  const t = getMessages(locale).nav;
  const homeHref = localizePublicPath("/", locale);
  const signInHref = localizePublicPath("/auth/sign-in", locale);

  return (
    <footer className="border-t border-border bg-surface-subtle">
      <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="space-y-2">
            <BrandLogo href={homeHref} size="sm" />
            {supportEmail ? (
              <p className="text-sm text-ink-muted">
                {t.supportPrefix}{" "}
                <a
                  href={`mailto:${supportEmail}`}
                  className="font-medium text-ink underline hover:text-accent"
                >
                  {supportEmail}
                </a>
              </p>
            ) : null}
          </div>

          <nav
            aria-label={t.footerLabel}
            className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-sm font-medium text-ink-muted sm:grid-cols-3"
          >
            <Link
              href={localizePublicPath("/send-an-item", locale)}
              className="hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {t.sendAnItem}
            </Link>
            <Link
              href={localizePublicPath("/for-travelers", locale)}
              className="hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {t.forTravelers}
            </Link>
            <Link
              href={localizePublicPath("/currency-exchange", locale)}
              className="hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {t.exchangeRmb}
            </Link>
            <Suspense
              fallback={
                <Link href={signInHref} className="hover:text-ink hover:underline">
                  {t.signIn}
                </Link>
              }
            >
              <FooterAccountLink locale={locale} />
            </Suspense>
            <Link
              href={localizePublicPath("/privacy", locale)}
              className="hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {t.privacyNotice}
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
