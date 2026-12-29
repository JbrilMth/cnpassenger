import type { MetadataRoute } from "next";
import { getConfiguredSiteUrl } from "@/lib/config/site";

export function buildRobotsConfig(siteUrl: string | null): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/send-an-item",
          "/for-travelers",
          "/currency-exchange",
          "/privacy",
          "/fr",
          "/fr/send-an-item",
          "/fr/for-travelers",
          "/fr/currency-exchange",
          "/fr/privacy",
        ],
        disallow: [
          "/admin",
          "/customer",
          "/traveler",
          "/onboarding",
          "/profile",
          "/auth/",
          "/apply/",
          "/fr/auth/",
          "/fr/apply/",
          "/fr/onboarding",
          "/api/",
        ],
      },
    ],
    ...(siteUrl ? { sitemap: `${siteUrl}/sitemap.xml` } : {}),
  };
}

export default function robots(): MetadataRoute.Robots {
  return buildRobotsConfig(getConfiguredSiteUrl());
}
