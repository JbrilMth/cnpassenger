import type { Metadata } from "next";
import { SendAnItemPageView } from "@/components/pages/SendAnItemPageView";
import { createPublicPageMetadata } from "@/lib/config/site";
import { getMessages } from "@/lib/i18n/messages";

const seo = getMessages("en").seo.sendAnItem;

export const metadata: Metadata = createPublicPageMetadata({
  title: seo.title,
  description: seo.description,
  pathname: "/send-an-item",
  locale: "en",
});

export default function SendAnItemPage() {
  return <SendAnItemPageView locale="en" />;
}
