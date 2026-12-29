"use client";

import { useId } from "react";
import { fieldClass, FieldError } from "@/components/ui/primitives";
import { COUNTRIES } from "@/lib/constants/locations";
import {
  DEFAULT_LOCALE,
  localizeCountryName,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

interface PhoneFieldGroupProps {
  phoneCode: string;
  phoneNumber: string;
  whatsappSameAsPhone: boolean;
  whatsappCode: string;
  whatsappNumber: string;
  onPhoneCodeChange: (val: string) => void;
  onPhoneNumberChange: (val: string) => void;
  onWhatsappSameChange: (val: boolean) => void;
  onWhatsappCodeChange: (val: string) => void;
  onWhatsappNumberChange: (val: string) => void;
  errors?: {
    phoneCode?: string;
    phoneNumber?: string;
    whatsappCode?: string;
    whatsappNumber?: string;
  };
  locale?: Locale;
}

export function PhoneFieldGroup({
  phoneCode,
  phoneNumber,
  whatsappSameAsPhone,
  whatsappCode,
  whatsappNumber,
  onPhoneCodeChange,
  onPhoneNumberChange,
  onWhatsappSameChange,
  onWhatsappCodeChange,
  onWhatsappNumberChange,
  errors,
  locale = DEFAULT_LOCALE,
}: PhoneFieldGroupProps) {
  const phoneCodeId = useId();
  const phoneInputId = useId();
  const waSameId = useId();
  const waCodeId = useId();
  const waInputId = useId();
  const codeListId = useId();
  const t = getMessages(locale).phoneFieldGroup;

  return (
    <div className="space-y-4">
      <div>
        <label
          htmlFor={phoneInputId}
          className="block text-sm font-medium text-ink"
        >
          {t.phoneLabel}
        </label>
        <div className="mt-1.5 flex gap-2">
          <div className="w-28 shrink-0 sm:w-32">
            <label htmlFor={phoneCodeId} className="sr-only">
              {t.phoneCallingCodeAria}
            </label>
            <input
              id={phoneCodeId}
              type="text"
              list={codeListId}
              value={phoneCode}
              onChange={(e) => onPhoneCodeChange(e.target.value)}
              placeholder="+86"
              required
              aria-label={t.phoneCallingCodeAria}
              aria-invalid={Boolean(errors?.phoneCode)}
              className={fieldClass({
                hasError: Boolean(errors?.phoneCode),
                tabular: true,
              })}
            />
          </div>
          <input
            id={phoneInputId}
            type="tel"
            inputMode="tel"
            value={phoneNumber}
            onChange={(e) => onPhoneNumberChange(e.target.value)}
            placeholder="138 0013 8000"
            required
            aria-invalid={Boolean(errors?.phoneNumber)}
            className={`flex-1 ${fieldClass({ hasError: Boolean(errors?.phoneNumber), tabular: true })}`}
          />
        </div>
        <p className="mt-1 text-xs text-ink-subtle">{t.phoneExamples}</p>
        <FieldError message={errors?.phoneCode} />
        <FieldError message={errors?.phoneNumber} />
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={waInputId}
            className="block text-sm font-medium text-ink"
          >
            {t.whatsappLabel}
          </label>
          <label
            htmlFor={waSameId}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-medium text-ink"
          >
            <input
              id={waSameId}
              type="checkbox"
              checked={whatsappSameAsPhone}
              onChange={(e) => onWhatsappSameChange(e.target.checked)}
              className="h-4 w-4 rounded border-border-strong accent-[#AC402A]"
            />
            {t.sameAsPhone}
          </label>
        </div>

        <div className="mt-1.5 flex gap-2">
          <div className="w-28 shrink-0 sm:w-32">
            <label htmlFor={waCodeId} className="sr-only">
              {t.whatsappCallingCodeAria}
            </label>
            <input
              id={waCodeId}
              type="text"
              list={codeListId}
              value={whatsappSameAsPhone ? phoneCode : whatsappCode}
              onChange={(e) => onWhatsappCodeChange(e.target.value)}
              disabled={whatsappSameAsPhone}
              placeholder="+86"
              required={!whatsappSameAsPhone}
              aria-label={t.whatsappCallingCodeAria}
              aria-invalid={Boolean(errors?.whatsappCode)}
              className={fieldClass({
                hasError: Boolean(errors?.whatsappCode),
                tabular: true,
              })}
            />
          </div>
          <input
            id={waInputId}
            type="tel"
            inputMode="tel"
            value={whatsappSameAsPhone ? phoneNumber : whatsappNumber}
            onChange={(e) => onWhatsappNumberChange(e.target.value)}
            disabled={whatsappSameAsPhone}
            placeholder="138 0013 8000"
            required={!whatsappSameAsPhone}
            aria-invalid={Boolean(errors?.whatsappNumber)}
            className={`flex-1 ${fieldClass({ hasError: Boolean(errors?.whatsappNumber), tabular: true })}`}
          />
        </div>
        <FieldError message={errors?.whatsappCode} />
        <FieldError message={errors?.whatsappNumber} />
      </div>

      <datalist id={codeListId}>
        {COUNTRIES.map((c) => {
          const localizedName = localizeCountryName(c.code, c.name, locale);
          return (
            <option key={`${c.callingCode}-${c.code}`} value={c.callingCode}>
              {`${c.callingCode} (${localizedName})`}
            </option>
          );
        })}
      </datalist>
    </div>
  );
}
