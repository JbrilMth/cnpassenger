import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaqSection } from "@/components/FaqSection";
import { HeroConversation } from "@/components/HeroConversation";
import { HomepageExchangeSection } from "@/components/HomepageExchangeSection";
import { PublicFooter } from "@/components/PublicFooter";
import { PublicSiteHeader } from "@/components/PublicHeaderServer";
import { buttonClass, textLinkClass } from "@/components/ui/primitives";
import { createPublicPageMetadata } from "@/lib/config/site";

export const metadata: Metadata = createPublicPageMetadata({
  title: "CNPassengers | Send Items, Offer Luggage Space & Exchange RMB",
  description:
    "Send an item with a traveler flying to or from China, offer space on your next flight, or ask CNPassengers for a private RMB exchange quote.",
  pathname: "/",
});

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicSiteHeader />

      <main className="flex-1">
        {/* 1. Delivery hero & customer-to-CNPassengers conversation */}
        <section
          aria-labelledby="hero-heading"
          className="py-10 sm:py-14 lg:py-16"
        >
          <div className="mx-auto grid max-w-[1200px] items-start gap-8 px-5 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
            <div className="lg:col-span-6">
              <h1
                id="hero-heading"
                className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]"
              >
                Sending something to or from China?
              </h1>
              <p className="mt-4 max-w-[60ch] text-[17px] leading-[1.65] text-ink-muted sm:text-[18px]">
                Tell us what it is and where it’s going. We’ll look for a
                traveler with room in their suitcase and message you the price
                before you decide.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/send-an-item"
                  className={buttonClass({ variant: "primary", size: "md" })}
                >
                  Send an item
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/for-travelers"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-navy bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-navy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  Earn while traveling
                </Link>
              </div>

              <div className="mt-4">
                <Link
                  href="/currency-exchange"
                  className={`inline-flex min-h-[36px] items-center gap-1.5 text-sm ${textLinkClass}`}
                >
                  Looking to exchange RMB?
                  <ArrowRight
                    className="h-3.5 w-3.5 text-accent"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroConversation />
            </div>
          </div>
        </section>

        {/* 2. Interactive currency exchange paper quote slip */}
        <HomepageExchangeSection />

        {/* 3. Traveler invitation */}
        <section
          aria-labelledby="travelers-heading"
          className="bg-canvas py-14 sm:py-16 lg:py-20"
        >
          <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-5 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-border bg-surface">
                <Image
                  src="/images/hero-packing.jpg"
                  alt="Hands packing folded sweaters into a carry-on suitcase with a luggage scale nearby"
                  width={1200}
                  height={900}
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className="aspect-[4/3] w-full object-cover object-center"
                />
              </div>
            </div>

            <div className="lg:col-span-6">
              <h2
                id="travelers-heading"
                className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
              >
                Got spare kilos on your next flight?
              </h2>
              <p className="mt-3.5 max-w-[60ch] text-[17px] leading-[1.65] text-ink-muted sm:text-[18px]">
                If you’re flying to or from China, you can earn a little extra
                by carrying an item along your route. You choose how much space
                to offer and set your price per kilo.
              </p>
              <p className="mt-3 text-base font-medium text-ink">
                We’ll tell you what the item is before you decide.
              </p>
              <div className="mt-6">
                <Link
                  href="/for-travelers"
                  className={buttonClass({ variant: "primary", size: "md" })}
                >
                  Offer suitcase space
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Practical FAQ */}
        <FaqSection />
      </main>

      <PublicFooter />
    </div>
  );
}
