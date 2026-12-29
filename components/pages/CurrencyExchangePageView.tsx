import { connection } from "next/server";
import { Suspense } from "react";
import { CurrencyExchangeForm } from "@/components/CurrencyExchangeForm";
import { PublicFooter } from "@/components/PublicFooter";
import { PublicSiteHeader } from "@/components/PublicHeaderServer";
import { db } from "@/db";
import { getActiveExchangeCurrencies } from "@/lib/domain/exchange";
import {
  BASE_RMB_OPTION,
  resolveExchangeShortcutParams,
  type ExchangeCurrencyOption,
} from "@/lib/domain/exchange-helpers";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

async function ExchangeFormLoader({
  searchParams,
  locale,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    side?: string;
    amount?: string;
  }>;
  locale: Locale;
}) {
  await connection();
  const params = await searchParams;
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

  const initial = loadError
    ? {
        initialSourceCode: "",
        initialTargetCode: "",
        initialAmountSide: "have" as const,
        initialAmount: "",
        focusAmountOnMount: false,
        focusFieldOnMount: null,
        initialNotice: null,
      }
    : resolveExchangeShortcutParams({
        from: params.from,
        to: params.to,
        side: params.side,
        amount: params.amount,
        base,
        partners,
        locale,
      });

  return (
    <CurrencyExchangeForm
      baseCurrency={base}
      partnerCurrencies={partners}
      initialLoadError={loadError}
      rawShortcutParams={{
        from: params.from,
        to: params.to,
        side: params.side,
        amount: params.amount,
      }}
      initialSourceCode={initial.initialSourceCode}
      initialTargetCode={initial.initialTargetCode}
      initialAmountSide={initial.initialAmountSide}
      initialAmount={initial.initialAmount}
      focusAmountOnMount={initial.focusAmountOnMount}
      focusFieldOnMount={initial.focusFieldOnMount}
      initialNotice={initial.initialNotice}
      locale={locale}
    />
  );
}

export function CurrencyExchangePageView({
  searchParams,
  locale = DEFAULT_LOCALE,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    side?: string;
    amount?: string;
  }>;
  locale?: Locale;
}) {
  const t = getMessages(locale).exchangePage;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicSiteHeader locale={locale} />

      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-10 sm:px-6 lg:py-12">
        <div className="mb-7">
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t.heading}
          </h1>
          <p className="mt-3 max-w-[60ch] text-[17px] leading-[1.65] text-ink-muted sm:text-[18px]">
            {t.body}
          </p>
          <p className="mt-2 text-sm font-medium text-ink">
            {t.supportingLine}
          </p>
        </div>

        <Suspense
          fallback={
            <div className="rounded-xl border border-border bg-surface p-6 text-sm text-ink-muted">
              {t.loadingCurrencies}
            </div>
          }
        >
          <ExchangeFormLoader searchParams={searchParams} locale={locale} />
        </Suspense>
      </main>

      <PublicFooter locale={locale} />
    </div>
  );
}
