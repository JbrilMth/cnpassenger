import Image from "next/image";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

interface ConversationMessage {
  id: string;
  speaker: "customer" | "brand";
  speakerLabel: string;
  text: string;
}

export function HeroConversation({
  locale = DEFAULT_LOCALE,
}: {
  locale?: Locale;
}) {
  const copy = getMessages(locale).home.conversation;

  const messages: readonly ConversationMessage[] = [
    {
      id: "msg-1",
      speaker: "customer",
      speakerLabel: copy.customerSpeaker,
      text: copy.messages[0],
    },
    {
      id: "msg-2",
      speaker: "brand",
      speakerLabel: copy.brandSpeaker,
      text: copy.messages[1],
    },
    {
      id: "msg-3",
      speaker: "customer",
      speakerLabel: copy.customerSpeaker,
      text: copy.messages[2],
    },
    {
      id: "msg-4",
      speaker: "brand",
      speakerLabel: copy.brandSpeaker,
      text: copy.messages[3],
    },
  ];

  return (
    <figure
      aria-label={copy.figureAriaLabel}
      className="overflow-hidden rounded-2xl border border-[#DFD8CA] bg-[#EFECE3] shadow-[0_12px_32px_-20px_rgba(20,45,59,0.28)]"
    >
      <div className="flex items-center gap-2 border-b border-[#E2DDD2] bg-[#FAF8F4] px-4 py-3 sm:px-5">
        <Image
          src="/images/icon.svg"
          alt=""
          width={22}
          height={22}
          aria-hidden="true"
          className="h-[22px] w-[22px] shrink-0"
        />
        <span className="text-sm font-semibold tracking-tight text-[#142D3B]">
          CNPassengers
        </span>
      </div>

      <ol
        aria-label={copy.listAriaLabel}
        className="space-y-3.5 px-3.5 py-4 sm:px-5 sm:py-5"
      >
        {messages.map((message) => {
          if (message.speaker === "customer") {
            return (
              <li key={message.id} className="flex justify-end">
                <p className="max-w-[84%] rounded-2xl rounded-br-sm border border-[#C3DFBA] bg-[#D8EED1] px-3.5 py-2.5 text-[15px] leading-[1.48] text-[#142D3B] shadow-[0_1px_1px_rgba(20,45,59,0.04)] sm:px-4">
                  <span className="sr-only">{message.speakerLabel}: </span>
                  {message.text}
                </p>
              </li>
            );
          }

          return (
            <li key={message.id} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E2DDD2] bg-white p-1"
              >
                <Image
                  src="/images/icon.svg"
                  alt=""
                  width={18}
                  height={18}
                  className="h-4 w-4"
                />
              </span>
              <p className="max-w-[82%] rounded-2xl rounded-bl-sm border border-[#E3DDD1] bg-white px-3.5 py-2.5 text-[15px] leading-[1.48] text-[#142D3B] shadow-[0_1px_2px_rgba(20,45,59,0.04)] sm:px-4">
                <span className="sr-only">{message.speakerLabel}: </span>
                {message.text}
              </p>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
