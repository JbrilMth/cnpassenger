import type { MetadataRoute } from "next";
import { getConfiguredSiteUrl } from "@/lib/config/site";

export function buildRobotsConfig(siteUrl: string | null): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/send-an-item", "/for-travelers", "/currency-exchange", "/privacy"],
        disallow: [
          "/admin",
          "/customer",
          "/traveler",
          "/onboarding",
          "/profile",
          "/auth/",
          "/apply/",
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
