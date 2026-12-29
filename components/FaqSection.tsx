"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { textLinkClass } from "@/components/ui/primitives";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

interface FaqItem {
  id: string;
  question: string;
  renderAnswer: () => React.ReactNode;
}

export function FaqSection({ locale = DEFAULT_LOCALE }: { locale?: Locale }) {
  const baseId = useId();
  const [openItems, setOpenItems] = useState<Record<number, boolean>>({
    0: true,
  });

  const faqCopy = getMessages(locale).home.faq;
  const routeCheckHref = localizePublicPath(
    "/send-an-item#check-route",
    locale
  );

  const items: readonly FaqItem[] = [
    {
      id: "route",
      question: faqCopy.items.routeQuestion,
      renderAnswer: () => (
        <>
          {faqCopy.items.routeAnswerBeforeLink}{" "}
          <Link href={routeCheckHref} className={textLinkClass}>
            {faqCopy.items.routeAnswerLinkText}
          </Link>{" "}
          {faqCopy.items.routeAnswerAfterLink}
        </>
      ),
    },
    {
      id: "cost",
      question: faqCopy.items.costQuestion,
      renderAnswer: () => faqCopy.items.costAnswer,
    },
    {
      id: "find-traveler",
      question: faqCopy.items.findTravelerQuestion,
      renderAnswer: () => faqCopy.items.findTravelerAnswer,
    },
    {
      id: "choose-carry",
      question: faqCopy.items.chooseCarryQuestion,
      renderAnswer: () => faqCopy.items.chooseCarryAnswer,
    },
    {
      id: "account-quote",
      question: faqCopy.items.accountQuoteQuestion,
      renderAnswer: () => faqCopy.items.accountQuoteAnswer,
    },
  ];

  function toggleItem(index: number) {
    setOpenItems((prev) => ({ ...prev, [index]: !prev[index] }));
  }

  return (
    <section
      aria-labelledby="faq-heading"
      className="border-t border-border bg-surface py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto grid max-w-[1200px] gap-8 px-5 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="lg:col-span-4">
          <h2
            id="faq-heading"
            className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            {faqCopy.heading}
          </h2>
        </div>

        <div className="divide-y divide-border border-y border-border lg:col-span-8">
          {items.map((item, index) => {
            const isOpen = Boolean(openItems[index]);
            const buttonId = `${baseId}-q-${index}`;
            const panelId = `${baseId}-a-${index}`;

            return (
              <div key={item.id}>
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(index)}
                    className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-4 py-4 text-left text-base font-semibold text-ink transition-colors duration-150 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-ink-subtle transition-transform duration-150 ${
                        isOpen ? "rotate-180 text-accent" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  hidden={!isOpen}
                  className="max-w-[60ch] pb-5 pr-6 text-[17px] leading-[1.6] text-ink-muted"
                >
                  <p>{item.renderAnswer()}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
