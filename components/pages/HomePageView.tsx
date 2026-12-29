import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaqSection } from "@/components/FaqSection";
import { HeroConversation } from "@/components/HeroConversation";
import { HomepageExchangeSection } from "@/components/HomepageExchangeSection";
import { PublicFooter } from "@/components/PublicFooter";
import { PublicSiteHeader } from "@/components/PublicHeaderServer";
import { buttonClass, textLinkClass } from "@/components/ui/primitives";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export function HomePageView({ locale = DEFAULT_LOCALE }: { locale?: Locale }) {
  const t = getMessages(locale).home;
  const sendItemHref = localizePublicPath("/send-an-item", locale);
  const forTravelersHref = localizePublicPath("/for-travelers", locale);
  const exchangeHref = localizePublicPath("/currency-exchange", locale);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicSiteHeader locale={locale} />

      <main className="flex-1">
        {/* 1. Delivery hero & customer-to-CNPassengers conversation */}
        <section
          aria-labelledby="hero-heading"
          className="py-10 sm:py-14 lg:py-16"
        >
          <div className="mx-auto grid max-w-[1200px] items-start gap-8 px-5 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
            <div className="lg:col-span-6">
              <h1
                id="hero-heading"
                className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]"
              >
                {t.heroHeading}
              </h1>
              <p className="mt-4 max-w-[60ch] text-[17px] leading-[1.65] text-ink-muted sm:text-[18px]">
                {t.heroBody}
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href={sendItemHref}
                  className={buttonClass({ variant: "primary", size: "md" })}
                >
                  {t.primaryCta}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href={forTravelersHref}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-navy bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-navy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {t.secondaryCta}
                </Link>
              </div>

              <div className="mt-4">
                <Link
                  href={exchangeHref}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 text-sm ${textLinkClass}`}
                >
                  {t.exchangeTextLink}
                  <ArrowRight
                    className="h-3.5 w-3.5 text-accent"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroConversation locale={locale} />
            </div>
          </div>
        </section>

        {/* 2. Interactive currency exchange booking bar */}
        <HomepageExchangeSection locale={locale} />

        {/* 3. Traveler invitation */}
        <section
          aria-labelledby="travelers-heading"
          className="bg-canvas py-14 sm:py-16 lg:py-20"
        >
          <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-5 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-border bg-surface">
                <Image
                  src="/images/hero-packing.jpg"
                  alt={t.traveler.imageAlt}
                  width={1200}
                  height={900}
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className="aspect-[4/3] w-full object-cover object-center"
                />
              </div>
            </div>

            <div className="lg:col-span-6">
              <h2
                id="travelers-heading"
                className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
              >
                {t.traveler.heading}
              </h2>
              <p className="mt-3.5 max-w-[60ch] text-[17px] leading-[1.65] text-ink-muted sm:text-[18px]">
                {t.traveler.body}
              </p>
              <p className="mt-3 text-base font-medium text-ink">
                {t.traveler.supportingLine}
              </p>
              <div className="mt-6">
                <Link
                  href={forTravelersHref}
                  className={buttonClass({ variant: "primary", size: "md" })}
                >
                  {t.traveler.cta}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Practical FAQ */}
        <FaqSection locale={locale} />
      </main>

      <PublicFooter locale={locale} />
    </div>
  );
}
