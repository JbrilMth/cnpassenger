import type { Metadata } from "next";
import { geistMono, geistSans, newsreaderSerif } from "@/app/fonts";
import "@/app/globals.css";
import { PublicNotFoundView } from "@/components/PublicStatusPages";

export const metadata: Metadata = {
  title: "404 — Page Not Found | CNPassengers",
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${newsreaderSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8F6F1] text-[#142D3B]">
        <PublicNotFoundView locale="en" />
      </body>
    </html>
  );
}
