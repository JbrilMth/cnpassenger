import type { Metadata } from "next";
import Link from "next/link";
import { PublicFooter } from "@/components/PublicFooter";
import { PublicSiteHeader } from "@/components/PublicHeaderServer";
import { textLinkClass } from "@/components/ui/primitives";
import {
  createPublicPageMetadata,
  getPublicSupportEmail,
} from "@/lib/config/site";

export const metadata: Metadata = createPublicPageMetadata({
  title: "Privacy Notice | CNPassengers",
  description:
    "How CNPassengers collects, uses, and keeps contact details private when coordinating deliveries, flights, and RMB exchange quotes.",
  pathname: "/privacy",
});

export default function PrivacyPage() {
  const supportEmail = getPublicSupportEmail();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicSiteHeader />

      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6 rounded-xl border border-border bg-surface p-6 sm:p-9">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                Privacy notice
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
                How your information is used
              </h1>
              <p className="mt-3 text-base leading-7 text-ink-muted">
                CNPassengers does not publish public traveler directories or
                share your phone number, WhatsApp number, or WeChat ID with
                other site visitors.
              </p>
            </div>

            <section className="space-y-2 border-t border-border pt-5">
              <h2 className="text-base font-semibold text-ink">
                Information we collect
              </h2>
              <p className="text-sm leading-6 text-ink-muted sm:text-base sm:leading-7">
                For delivery requests and traveler trips, we collect your
                account email address (used for sign-in codes), display
                username, contact details (phone, WhatsApp, WeChat ID), and the
                route, item weight, dates, and pricing notes you enter. For RMB
                currency exchange requests, we collect your selected currency
                pair, entered amount, and WeChat, WhatsApp, or phone contact
                details.
              </p>
            </section>

            <section className="space-y-2 border-t border-border pt-5">
              <h2 className="text-base font-semibold text-ink">
                How coordinators use it
              </h2>
              <p className="text-sm leading-6 text-ink-muted sm:text-base sm:leading-7">
                Authorized CNPassengers coordinators review your submission and
                contact you privately to confirm prices, schedules, or exchange
                quotes. Details for a matched shipment are shared between a
                customer and traveler only after both sides confirm.
              </p>
            </section>

            <section className="space-y-2 border-t border-border pt-5">
              <h2 className="text-base font-semibold text-ink">
                Managing or updating your details
              </h2>
              <p className="text-sm leading-6 text-ink-muted sm:text-base sm:leading-7">
                Registered customers and travelers can update saved contact
                details after signing in under{" "}
                <Link href="/profile" className={textLinkClass}>
                  Contact profile
                </Link>
                .
                {supportEmail ? (
                  <>
                    {" "}
                    For questions or removal requests, write to{" "}
                    <a
                      href={`mailto:${supportEmail}`}
                      className={textLinkClass}
                    >
                      {supportEmail}
                    </a>
                    .
                  </>
                ) : null}
              </p>
            </section>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
