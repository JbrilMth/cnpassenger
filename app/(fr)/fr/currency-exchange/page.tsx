import type { Metadata } from "next";
import { CurrencyExchangePageView } from "@/components/pages/CurrencyExchangePageView";
import { createPublicPageMetadata } from "@/lib/config/site";
import { getMessages } from "@/lib/i18n/messages";

const seo = getMessages("fr").seo.currencyExchange;

export const metadata: Metadata = createPublicPageMetadata({
  title: seo.title,
  description: seo.description,
  pathname: "/currency-exchange",
  locale: "fr",
});

export default function FrenchCurrencyExchangePage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    side?: string;
    amount?: string;
  }>;
}) {
  return <CurrencyExchangePageView searchParams={searchParams} locale="fr" />;
}
