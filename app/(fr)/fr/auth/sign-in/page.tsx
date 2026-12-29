import type { Metadata } from "next";
import { SignInPageView } from "@/components/pages/AuthPages";
import { getMessages } from "@/lib/i18n/messages";

const seo = getMessages("fr").seo.signIn;

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  robots: { index: false, follow: false },
};

export default function FrenchSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string; error?: string }>;
}) {
  return <SignInPageView searchParams={searchParams} locale="fr" />;
}
