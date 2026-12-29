import type { Metadata } from "next";
import { OnboardingPageView } from "@/components/pages/AuthPages";
import { getMessages } from "@/lib/i18n/messages";

const seo = getMessages("en").seo.onboarding;

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  robots: { index: false, follow: false },
};

export default function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  return <OnboardingPageView searchParams={searchParams} locale="en" />;
}
