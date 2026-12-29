import { ApplyCustomerEntryPageView } from "@/components/pages/AuthPages";

export default function ApplyCustomerEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  return <ApplyCustomerEntryPageView searchParams={searchParams} locale="en" />;
}
