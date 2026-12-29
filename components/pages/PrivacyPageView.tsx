import Link from "next/link";
import { PublicFooter } from "@/components/PublicFooter";
import { PublicSiteHeader } from "@/components/PublicHeaderServer";
import { textLinkClass } from "@/components/ui/primitives";
import { getPublicSupportEmail } from "@/lib/config/site";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export function PrivacyPageView({
  locale = DEFAULT_LOCALE,
}: {
  locale?: Locale;
}) {
  const supportEmail = getPublicSupportEmail();
  const t = getMessages(locale).privacy;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicSiteHeader locale={locale} />

      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6 rounded-xl border border-border bg-surface p-6 sm:p-9">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                {t.eyebrow}
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
                {t.heading}
              </h1>
              <p className="mt-3 text-base leading-7 text-ink-muted">
                {t.intro}
              </p>
            </div>

            <section className="space-y-2 border-t border-border pt-5">
              <h2 className="text-base font-semibold text-ink">
                {t.collectHeading}
              </h2>
              <p className="text-sm leading-6 text-ink-muted sm:text-base sm:leading-7">
                {t.collectBody}
              </p>
            </section>

            <section className="space-y-2 border-t border-border pt-5">
              <h2 className="text-base font-semibold text-ink">
                {t.coordinatorsHeading}
              </h2>
              <p className="text-sm leading-6 text-ink-muted sm:text-base sm:leading-7">
                {t.coordinatorsBody}
              </p>
            </section>

            <section className="space-y-2 border-t border-border pt-5">
              <h2 className="text-base font-semibold text-ink">
                {t.manageHeading}
              </h2>
              <p className="text-sm leading-6 text-ink-muted sm:text-base sm:leading-7">
                {t.manageBodyBeforeLink}{" "}
                <Link href="/profile" className={textLinkClass}>
                  {t.contactProfileLink}
                </Link>
                {t.manageBodyAfterLink}
                {supportEmail ? (
                  <>
                    {" "}
                    {t.questionsBeforeEmail}{" "}
                    <a
                      href={`mailto:${supportEmail}`}
                      className={textLinkClass}
                    >
                      {supportEmail}
                    </a>
                    {t.questionsAfterEmail}
                  </>
                ) : null}
              </p>
            </section>
          </div>
        </div>
      </main>

      <PublicFooter locale={locale} />
    </div>
  );
}
