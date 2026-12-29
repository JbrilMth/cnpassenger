import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CurrencyExchangeForm } from "@/components/CurrencyExchangeForm";
import { PublicFooter } from "@/components/PublicFooter";
import { PublicSiteHeader } from "@/components/PublicHeaderServer";
import { db } from "@/db";
import { createPublicPageMetadata } from "@/lib/config/site";
import { getActiveExchangeCurrencies } from "@/lib/domain/exchange";
import {
  BASE_RMB_OPTION,
  resolveExchangeShortcutParams,
  type ExchangeCurrencyOption,
} from "@/lib/domain/exchange-helpers";

export const metadata: Metadata = createPublicPageMetadata({
  title: "Chinese Yuan (RMB) Exchange Quotes | CNPassengers",
  description:
    "Request a private quote to exchange Chinese yuan. Enter the amount you have or want to receive. No account needed.",
  pathname: "/currency-exchange",
});

async function ExchangeFormLoader({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    side?: string;
    amount?: string;
  }>;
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
    />
  );
}

export default function CurrencyExchangePage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    side?: string;
    amount?: string;
  }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicSiteHeader />

      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-10 sm:px-6 lg:py-12">
        <div className="mb-7">
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Get an RMB exchange quote
          </h1>
          <p className="mt-3 max-w-[60ch] text-[17px] leading-[1.65] text-ink-muted sm:text-[18px]">
            Tell us the amount you have or the amount you need. We’ll reply
            privately with a rate.
          </p>
          <p className="mt-2 text-sm font-medium text-ink">
            No sign-up needed. We aim to reply in 5–10 minutes.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="rounded-xl border border-border bg-surface p-6 text-sm text-ink-muted">
              Loading available currencies…
            </div>
          }
        >
          <ExchangeFormLoader searchParams={searchParams} />
        </Suspense>
      </main>

      <PublicFooter />
    </div>
  );
}
