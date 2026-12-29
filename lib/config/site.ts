import type { Metadata } from "next";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  stripLocalePrefix,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

const LOCAL_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "[::1]",
]);

function isDisallowedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (LOCAL_HOSTNAMES.has(lower)) return true;
  if (lower.endsWith(".local") || lower.endsWith(".localhost")) return true;
  return false;
}

/**
 * Resolves the production site origin from NEXT_PUBLIC_SITE_URL or SITE_URL.
 * Returns null in localhost / unconfigured environments so localhost is never
 * published as a canonical URL or sitemap address.
 */
export function getConfiguredSiteUrl(
  env: Record<string, string | undefined> = process.env
): string | null {
  const raw =
    env.NEXT_PUBLIC_SITE_URL?.trim() || env.SITE_URL?.trim() || "";
  if (!raw) return null;

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (isDisallowedHostname(parsed.hostname)) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function getPublicSupportEmail(
  env: Record<string, string | undefined> = process.env
): string | null {
  const raw = env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "";
  if (!raw || !raw.includes("@")) return null;
  return raw;
}

export function createPublicPageMetadata({
  title,
  description,
  pathname,
  locale = DEFAULT_LOCALE,
  env = process.env,
}: {
  title: string;
  description: string;
  pathname: string;
  locale?: Locale;
  env?: Record<string, string | undefined>;
}): Metadata {
  const siteUrl = getConfiguredSiteUrl(env);
  const basePathname = stripLocalePrefix(pathname);
  const enPathname = localizePublicPath(basePathname, "en");
  const frPathname = localizePublicPath(basePathname, "fr");
  const canonicalPathname = locale === "fr" ? frPathname : enPathname;
  const ogAlt = getMessages(locale).seo.home.ogImageAlt;

  return {
    title,
    description,
    ...(siteUrl
      ? {
          alternates: {
            canonical: new URL(canonicalPathname, siteUrl).toString(),
            languages: {
              en: new URL(enPathname, siteUrl).toString(),
              fr: new URL(frPathname, siteUrl).toString(),
              "x-default": new URL(enPathname, siteUrl).toString(),
            },
          },
        }
      : {}),
    openGraph: {
      type: "website",
      siteName: "CNPassengers",
      locale: locale === "fr" ? "fr_FR" : "en_US",
      alternateLocale: locale === "fr" ? ["en_US"] : ["fr_FR"],
      title,
      description,
      ...(siteUrl
        ? {
            url: new URL(canonicalPathname, siteUrl).toString(),
            images: [
              {
                url: new URL("/images/hero-packing.jpg", siteUrl).toString(),
                width: 1200,
                height: 900,
                alt: ogAlt,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: siteUrl ? "summary_large_image" : "summary",
      title,
      description,
      ...(siteUrl
        ? { images: [new URL("/images/hero-packing.jpg", siteUrl).toString()] }
        : {}),
    },
  };
}

export function createRootLayoutMetadata(
  locale: Locale,
  env: Record<string, string | undefined> = process.env
): Metadata {
  const configuredSiteUrl = getConfiguredSiteUrl(env);
  const seo = getMessages(locale).seo.home;

  return {
    ...(configuredSiteUrl ? { metadataBase: new URL(configuredSiteUrl) } : {}),
    title: seo.title,
    description: seo.description,
    openGraph: {
      type: "website",
      siteName: "CNPassengers",
      locale: locale === "fr" ? "fr_FR" : "en_US",
      alternateLocale: locale === "fr" ? ["en_US"] : ["fr_FR"],
      title: seo.title,
      description: seo.description,
      ...(configuredSiteUrl
        ? {
            images: [
              {
                url: "/images/hero-packing.jpg",
                width: 1200,
                height: 900,
                alt: seo.ogImageAlt,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: configuredSiteUrl ? "summary_large_image" : "summary",
      title: seo.title,
      description: seo.description,
      ...(configuredSiteUrl ? { images: ["/images/hero-packing.jpg"] } : {}),
    },
  };
}
