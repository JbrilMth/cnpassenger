"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { textLinkClass } from "@/components/ui/primitives";

interface FaqItem {
  question: string;
  renderAnswer: () => React.ReactNode;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "Can you help with my route?",
    renderAnswer: () => (
      <>
        Every trip starts or ends in China.{" "}
        <Link href="/send-an-item#check-route" className={textLinkClass}>
          Check the two countries
        </Link>{" "}
        on our Send an item page to see whether you can make a request.
      </>
    ),
  },
  {
    question: "How much will it cost to send my item?",
    renderAnswer: () =>
      "Travelers set a price per kilo. If we find someone for your item, we’ll tell you the total before you agree.",
  },
  {
    question: "Do I need to find a traveler myself?",
    renderAnswer: () =>
      "No. Tell us what you’d like to send. We’ll look for someone flying your way and contact you privately if we find a fit.",
  },
  {
    question: "Can I choose what I carry?",
    renderAnswer: () =>
      "Yes. You can set limits when you add your trip. We’ll share the item details with you so you can decide.",
  },
  {
    question: "Do I need an account for a currency quote?",
    renderAnswer: () =>
      "No. Choose your currencies and leave your contact details. We’ll reply to you privately.",
  },
];

export function FaqSection() {
  const baseId = useId();
  const [openItems, setOpenItems] = useState<Record<number, boolean>>({
    0: true,
  });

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
            Before you send or travel
          </h2>
        </div>

        <div className="divide-y divide-border border-y border-border lg:col-span-8">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = Boolean(openItems[index]);
            const buttonId = `${baseId}-q-${index}`;
            const panelId = `${baseId}-a-${index}`;

            return (
              <div key={item.question}>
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
