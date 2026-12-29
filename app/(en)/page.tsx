import type { Metadata } from "next";
import { HomePageView } from "@/components/pages/HomePageView";
import { createPublicPageMetadata } from "@/lib/config/site";
import { getMessages } from "@/lib/i18n/messages";

const seo = getMessages("en").seo.home;

export const metadata: Metadata = createPublicPageMetadata({
  title: seo.title,
  description: seo.description,
  pathname: "/",
  locale: "en",
});

export default function HomePage() {
  return <HomePageView locale="en" />;
}
