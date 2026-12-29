import type { Metadata } from "next";
import { OnboardingPageView } from "@/components/pages/AuthPages";
import { getMessages } from "@/lib/i18n/messages";

const seo = getMessages("fr").seo.onboarding;

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  robots: { index: false, follow: false },
};

export default function FrenchOnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  return <OnboardingPageView searchParams={searchParams} locale="fr" />;
}
