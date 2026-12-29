import { ApplyCustomerEntryPageView } from "@/components/pages/AuthPages";

export default function FrenchApplyCustomerEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  return <ApplyCustomerEntryPageView searchParams={searchParams} locale="fr" />;
}
