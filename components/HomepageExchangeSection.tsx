import { Clock } from "lucide-react";
import Image from "next/image";
import { connection } from "next/server";
import { Suspense } from "react";
import { HomepageExchangeSlip } from "@/components/HomepageExchangeSlip";
import { db } from "@/db";
import { getActiveExchangeCurrencies } from "@/lib/domain/exchange";
import {
  BASE_RMB_OPTION,
  type ExchangeCurrencyOption,
} from "@/lib/domain/exchange-helpers";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export function HomepageExchangeBandView({
  baseCurrency = BASE_RMB_OPTION,
  partnerCurrencies,
  loadError = false,
  locale = DEFAULT_LOCALE,
}: {
  baseCurrency?: ExchangeCurrencyOption;
  partnerCurrencies: ExchangeCurrencyOption[];
  loadError?: boolean;
  locale?: Locale;
}) {
  const t = getMessages(locale).home.exchange;

  if (!loadError && partnerCurrencies.length === 0) {
    return (
      <section
        aria-labelledby="exchange-heading"
        className="border-y border-border bg-canvas-soft py-12 sm:py-16"
      >
        <div className="mx-auto max-w-[1200px] px-5 text-center sm:px-6 lg:px-8">
          <h2
            id="exchange-heading"
            className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            {t.pausedHeading}
          </h2>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="exchange-heading"
      className="border-y border-border bg-canvas"
    >
      {/* Full-width Shanghai waterfront panorama */}
      <div className="relative h-[165px] w-full overflow-hidden bg-[#DCE6F0] sm:h-[215px] lg:h-[260px]">
        <Image
          src="/images/shanghai-waterfront.jpg"
          alt={t.panoramaAlt}
          fill
          sizes="100vw"
          className="object-cover object-[center_64%]"
        />
      </div>

      {/* Single continuous white booking bar aligned with homepage gutters, straddling the panorama and warm-ivory band */}
      <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
        <div className="relative z-10 -mt-10 sm:-mt-11 lg:-mt-11">
          <HomepageExchangeSlip
            baseCurrency={baseCurrency}
            partnerCurrencies={partnerCurrencies}
            initialLoadError={loadError}
            locale={locale}
          />
        </div>

        {/* Centered editorial headline and supporting copy below the bar */}
        <div className="pt-9 pb-14 text-center sm:pt-11 sm:pb-16 lg:pt-12 lg:pb-20">
          <h2
            id="exchange-heading"
            className="text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]"
          >
            {t.heading}
          </h2>
          <p className="mx-auto mt-3 max-w-[52ch] text-[17px] leading-[1.6] text-ink-muted sm:text-[18px]">
            {t.description}
          </p>
          <p className="mx-auto mt-3 max-w-[44ch] text-sm leading-6 text-ink-subtle sm:max-w-none sm:text-[15px]">
            <Clock
              className="-mt-0.5 mr-1.5 inline-block h-4 w-4 align-middle text-ink-muted"
              aria-hidden="true"
            />
            {t.supportingLine}
          </p>
        </div>
      </div>
    </section>
  );
}

async function DynamicHomepageExchangeBand({ locale }: { locale: Locale }) {
  await connection();
  let base: ExchangeCurrencyOption = BASE_RMB_OPTION;
  let partners: ExchangeCurrencyOption[] = [];
  let loadError = false;
  try {
    const active = await getActiveExchangeCurrencies(db);
    base = active.base;
    partners = active.partners;
  } catch {
    loadError = true;
  }
  return (
    <HomepageExchangeBandView
      baseCurrency={base}
      partnerCurrencies={partners}
      loadError={loadError}
      locale={locale}
    />
  );
}

export function HomepageExchangeSection({
  locale = DEFAULT_LOCALE,
}: {
  locale?: Locale;
}) {
  const t = getMessages(locale).home.exchange;

  return (
    <Suspense
      fallback={
        <section
          aria-labelledby="exchange-heading"
          className="border-y border-border bg-canvas"
        >
          <div className="h-[165px] w-full bg-[#DCE6F0] sm:h-[215px] lg:h-[260px]" />
          <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
            <div className="relative z-10 -mt-10 rounded-2xl border border-border bg-surface px-6 py-5 text-sm text-ink-muted shadow-sm sm:-mt-11">
              {t.loading}
            </div>
            <div className="pt-9 pb-14 text-center sm:pt-11 sm:pb-16">
              <h2
                id="exchange-heading"
                className="text-3xl font-bold tracking-tight text-ink sm:text-4xl"
              >
                {t.heading}
              </h2>
              <p className="mx-auto mt-3 max-w-[52ch] text-[17px] leading-[1.6] text-ink-muted">
                {t.description}
              </p>
            </div>
          </div>
        </section>
      }
    >
      <DynamicHomepageExchangeBand locale={locale} />
    </Suspense>
  );
}
