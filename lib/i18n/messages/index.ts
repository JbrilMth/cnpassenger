import type { Locale } from "@/lib/i18n/config";
import { EN_MESSAGES, type PublicMessages } from "@/lib/i18n/messages/en";
import { FR_MESSAGES } from "@/lib/i18n/messages/fr";

export type { PublicMessages };

const MESSAGE_CATALOGS: Record<Locale, PublicMessages> = {
  en: EN_MESSAGES,
  fr: FR_MESSAGES,
};

export function getMessages(locale: Locale): PublicMessages {
  return MESSAGE_CATALOGS[locale] ?? EN_MESSAGES;
}

export { EN_MESSAGES, FR_MESSAGES };
