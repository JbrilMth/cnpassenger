import type { MetadataRoute } from "next";
import { getConfiguredSiteUrl } from "@/lib/config/site";
import { localizePublicPath } from "@/lib/i18n/config";

const PUBLIC_SITEMAP_PATHS = [
  { path: "/", priority: 1, changeFrequency: "weekly" as const },
  { path: "/send-an-item", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/for-travelers", priority: 0.9, changeFrequency: "weekly" as const },
  {
    path: "/currency-exchange",
    priority: 0.9,
    changeFrequency: "weekly" as const,
  },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" as const },
];

export function buildSitemapEntries(
  siteUrl: string | null
): MetadataRoute.Sitemap {
  if (!siteUrl) {
    return [];
  }

  const entries: MetadataRoute.Sitemap = [];

  for (const entry of PUBLIC_SITEMAP_PATHS) {
    const enUrl = new URL(localizePublicPath(entry.path, "en"), siteUrl).toString();
    const frUrl = new URL(localizePublicPath(entry.path, "fr"), siteUrl).toString();
    const alternates = {
      languages: {
        en: enUrl,
        fr: frUrl,
      },
    };

    entries.push({
      url: enUrl,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
      alternates,
    });
    entries.push({
      url: frUrl,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
      alternates,
    });
  }

  return entries;
}

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemapEntries(getConfiguredSiteUrl());
}
