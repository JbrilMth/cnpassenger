import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2 } from "lucide-react";
import { PublicFooter } from "@/components/PublicFooter";
import { PublicSiteHeader } from "@/components/PublicHeaderServer";
import {
  RoleAwareServiceAction,
  RoleAwareServiceActionFallback,
} from "@/components/RoleAwareServiceAction";
import { textLinkClass } from "@/components/ui/primitives";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export function ForTravelersPageView({
  locale = DEFAULT_LOCALE,
}: {
  locale?: Locale;
}) {
  const t = getMessages(locale).forTravelers;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicSiteHeader locale={locale} />

      <main className="flex-1 py-10 sm:py-14 lg:py-16">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
          <div className="max-w-[60ch]">
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {t.heading}
            </h1>
            <p className="mt-4 text-[17px] leading-[1.65] text-ink-muted sm:text-[18px]">
              {t.body}
            </p>
            <p className="mt-3 text-base font-medium text-ink">
              {t.supportingLine}
            </p>

            <div className="mt-7">
              <Suspense
                fallback={
                  <RoleAwareServiceActionFallback
                    targetRole="traveler"
                    ctaLabel={t.cta}
                    guestHelper={t.guestHelper}
                    locale={locale}
                  />
                }
              >
                <RoleAwareServiceAction
                  targetRole="traveler"
                  ctaLabel={t.cta}
                  guestHelper={t.guestHelper}
                  locale={locale}
                />
              </Suspense>
            </div>
          </div>

          <div className="mt-12 grid gap-10 border-t border-border pt-10 lg:grid-cols-12 lg:gap-12">
            <section
              aria-labelledby="traveler-before-yes-heading"
              className="lg:col-span-6"
            >
              <h2
                id="traveler-before-yes-heading"
                className="text-2xl font-semibold tracking-tight text-ink"
              >
                {t.beforeYesHeading}
              </h2>
              <p className="mt-3 max-w-[60ch] text-[17px] leading-[1.65] text-ink-muted">
                {t.beforeYesBody}
              </p>
            </section>

            <section
              aria-labelledby="traveler-handy-heading"
              className="lg:col-span-6"
            >
              <h2
                id="traveler-handy-heading"
                className="text-xl font-semibold tracking-tight text-ink"
              >
                {t.haveHandyHeading}
              </h2>
              <ul className="mt-4 space-y-3">
                {t.haveHandyItems.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-[17px] leading-[1.55] text-ink-muted"
                  >
                    <CheckCircle2
                      className="mt-1.5 h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="mt-12 border-t border-border pt-7 text-base text-ink-muted">
            {t.bottomPrompt}{" "}
            <Link
              href={localizePublicPath("/send-an-item", locale)}
              className={textLinkClass}
            >
              {t.bottomLink}
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter locale={locale} />
    </div>
  );
}
