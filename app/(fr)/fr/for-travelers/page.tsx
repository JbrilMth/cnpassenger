import type { Metadata } from "next";
import { ForTravelersPageView } from "@/components/pages/ForTravelersPageView";
import { createPublicPageMetadata } from "@/lib/config/site";
import { getMessages } from "@/lib/i18n/messages";

const seo = getMessages("fr").seo.forTravelers;

export const metadata: Metadata = createPublicPageMetadata({
  title: seo.title,
  description: seo.description,
  pathname: "/for-travelers",
  locale: "fr",
});

export default function FrenchForTravelersPage() {
  return <ForTravelersPageView locale="fr" />;
}
