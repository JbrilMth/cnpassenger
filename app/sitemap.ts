import type { MetadataRoute } from "next";
import { getConfiguredSiteUrl } from "@/lib/config/site";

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

  return PUBLIC_SITEMAP_PATHS.map((entry) => ({
    url: new URL(entry.path, siteUrl).toString(),
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemapEntries(getConfiguredSiteUrl());
}
