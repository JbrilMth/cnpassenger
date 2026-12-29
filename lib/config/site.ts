import type { Metadata } from "next";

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
  env = process.env,
}: {
  title: string;
  description: string;
  pathname: string;
  env?: Record<string, string | undefined>;
}): Metadata {
  const siteUrl = getConfiguredSiteUrl(env);
  return {
    title,
    description,
    ...(siteUrl
      ? {
          alternates: {
            canonical: new URL(pathname, siteUrl).toString(),
          },
        }
      : {}),
    openGraph: {
      type: "website",
      siteName: "CNPassengers",
      title,
      description,
      ...(siteUrl
        ? {
            url: new URL(pathname, siteUrl).toString(),
            images: [
              {
                url: new URL("/images/hero-packing.jpg", siteUrl).toString(),
                width: 1200,
                height: 900,
                alt: "Packing folded clothing into a suitcase with a luggage scale nearby",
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
