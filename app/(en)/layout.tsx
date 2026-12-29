import type { Metadata } from "next";
import { geistMono, geistSans, newsreaderSerif } from "@/app/fonts";
import "@/app/globals.css";
import { createRootLayoutMetadata } from "@/lib/config/site";

export const metadata: Metadata = createRootLayoutMetadata("en");

export default function EnglishRootLayout({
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
