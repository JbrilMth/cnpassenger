import type { Metadata } from "next";
import { PrivacyPageView } from "@/components/pages/PrivacyPageView";
import { createPublicPageMetadata } from "@/lib/config/site";
import { getMessages } from "@/lib/i18n/messages";

const seo = getMessages("fr").seo.privacy;

export const metadata: Metadata = createPublicPageMetadata({
  title: seo.title,
  description: seo.description,
  pathname: "/privacy",
  locale: "fr",
});

export default function FrenchPrivacyPage() {
  return <PrivacyPageView locale="fr" />;
}
