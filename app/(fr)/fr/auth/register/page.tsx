import type { Metadata } from "next";
import { RegisterPageView } from "@/components/pages/AuthPages";
import { getMessages } from "@/lib/i18n/messages";

const seo = getMessages("fr").seo.register;

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  robots: { index: false, follow: false },
};

export default function FrenchRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  return <RegisterPageView searchParams={searchParams} locale="fr" />;
}
