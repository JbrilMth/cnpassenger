import type { Metadata } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import { getConfiguredSiteUrl } from "@/lib/config/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const newsreaderSerif = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const configuredSiteUrl = getConfiguredSiteUrl();

export const metadata: Metadata = {
  ...(configuredSiteUrl ? { metadataBase: new URL(configuredSiteUrl) } : {}),
  title: "CNPassengers | Send Items, Offer Luggage Space & Exchange RMB",
  description:
    "Send an item with a traveler flying to or from China, offer space on your next flight, or ask CNPassengers for a private RMB exchange quote.",
  openGraph: {
    type: "website",
    siteName: "CNPassengers",
    title: "CNPassengers | Send Items, Offer Luggage Space & Exchange RMB",
    description:
      "Send an item with a traveler flying to or from China, offer space on your next flight, or ask CNPassengers for a private RMB exchange quote.",
    ...(configuredSiteUrl
      ? {
          images: [
            {
              url: "/images/hero-packing.jpg",
              width: 1200,
              height: 900,
              alt: "Hands packing folded sweaters into a carry-on suitcase with a luggage scale nearby",
            },
          ],
        }
      : {}),
  },
  twitter: {
    card: configuredSiteUrl ? "summary_large_image" : "summary",
    title: "CNPassengers | Send Items, Offer Luggage Space & Exchange RMB",
    description:
      "Send an item with a traveler flying to or from China, offer space on your next flight, or ask CNPassengers for a private RMB exchange quote.",
    ...(configuredSiteUrl ? { images: ["/images/hero-packing.jpg"] } : {}),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${newsreaderSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8F6F1] text-[#142D3B]">
        {children}
      </body>
    </html>
  );
}
