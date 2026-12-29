import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2 } from "lucide-react";
import { PublicFooter } from "@/components/PublicFooter";
import { PublicSiteHeader } from "@/components/PublicHeaderServer";
import {
  RoleAwareServiceAction,
  RoleAwareServiceActionFallback,
} from "@/components/RoleAwareServiceAction";
import { textLinkClass } from "@/components/ui/primitives";
import { createPublicPageMetadata } from "@/lib/config/site";

export const metadata: Metadata = createPublicPageMetadata({
  title: "Earn from Spare Luggage Space on China Flights | CNPassengers",
  description:
    "Flying to or from China? Offer your spare kilos, set your price in RMB, and choose what you’re comfortable carrying.",
  pathname: "/for-travelers",
});

const HAVE_HANDY_ITEMS = [
  "Your flight details",
  "The kilos you can spare and your price in RMB per kilo",
  "The last day you can receive items",
  "Any limits on what you’ll carry",
] as const;

export default function ForTravelersPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicSiteHeader />

      <main className="flex-1 py-10 sm:py-14 lg:py-16">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
          <div className="max-w-[60ch]">
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Got room in your suitcase?
            </h1>
            <p className="mt-4 text-[17px] leading-[1.65] text-ink-muted sm:text-[18px]">
              Flying to or from China? Tell us how many kilos you can spare and
              what you’d like to earn per kilo. We’ll get in touch if someone
              has an item that fits your trip.
            </p>
            <p className="mt-3 text-base font-medium text-ink">
              We’ll tell you what the item is before you decide.
            </p>

            <div className="mt-7">
              <Suspense
                fallback={
                  <RoleAwareServiceActionFallback
                    targetRole="traveler"
                    ctaLabel="Add my trip"
                    guestHelper="Sign in to add your flight and manage your trip."
                  />
                }
              >
                <RoleAwareServiceAction
                  targetRole="traveler"
                  ctaLabel="Add my trip"
                  guestHelper="Sign in to add your flight and manage your trip."
                />
              </Suspense>
            </div>
          </div>

          <div className="mt-12 grid gap-10 border-t border-border pt-10 lg:grid-cols-12 lg:gap-12">
            <section
              aria-labelledby="traveler-before-yes-heading"
              className="lg:col-span-6"
            >
              <h2
                id="traveler-before-yes-heading"
                className="text-2xl font-semibold tracking-tight text-ink"
              >
                What will I know before I say yes?
              </h2>
              <p className="mt-3 max-w-[60ch] text-[17px] leading-[1.65] text-ink-muted">
                We’ll tell you what the item is, how much it weighs, and where
                it needs to go. You can ask questions and decide whether it
                works for your trip.
              </p>
            </section>

            <section
              aria-labelledby="traveler-handy-heading"
              className="lg:col-span-6"
            >
              <h2
                id="traveler-handy-heading"
                className="text-xl font-semibold tracking-tight text-ink"
              >
                Have these handy
              </h2>
              <ul className="mt-4 space-y-3">
                {HAVE_HANDY_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-[17px] leading-[1.55] text-ink-muted"
                  >
                    <CheckCircle2
                      className="mt-1.5 h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="mt-12 border-t border-border pt-7 text-base text-ink-muted">
            Sending something instead?{" "}
            <Link href="/send-an-item" className={textLinkClass}>
              Send an item.
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
