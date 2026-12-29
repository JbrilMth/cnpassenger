"use client";

import { useId } from "react";
import { fieldClass, FieldError } from "@/components/ui/primitives";
import { CALLING_CODES } from "@/lib/constants/locations";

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
}: PhoneFieldGroupProps) {
  const phoneCodeId = useId();
  const phoneInputId = useId();
  const waSameId = useId();
  const waCodeId = useId();
  const waInputId = useId();
  const codeListId = useId();

  return (
    <div className="space-y-4">
      <div>
        <label
          htmlFor={phoneInputId}
          className="block text-sm font-medium text-ink"
        >
          Phone number (with country calling code)
        </label>
        <div className="mt-1.5 flex gap-2">
          <div className="w-28 shrink-0 sm:w-32">
            <label htmlFor={phoneCodeId} className="sr-only">
              Phone country calling code
            </label>
            <input
              id={phoneCodeId}
              type="text"
              list={codeListId}
              value={phoneCode}
              onChange={(e) => onPhoneCodeChange(e.target.value)}
              placeholder="+86"
              required
              aria-label="Phone country calling code"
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
        <p className="mt-1 text-xs text-ink-subtle">
          Examples: +86 for China, +1 for US/Canada, +44 for UK, +33 for France,
          +212 for Morocco.
        </p>
        <FieldError message={errors?.phoneCode} />
        <FieldError message={errors?.phoneNumber} />
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={waInputId}
            className="block text-sm font-medium text-ink"
          >
            WhatsApp number (with country calling code)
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
            Same as phone number
          </label>
        </div>

        <div className="mt-1.5 flex gap-2">
          <div className="w-28 shrink-0 sm:w-32">
            <label htmlFor={waCodeId} className="sr-only">
              WhatsApp country calling code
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
              aria-label="WhatsApp country calling code"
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
        {CALLING_CODES.map((c) => (
          <option key={`${c.value}-${c.country}`} value={c.value}>
            {c.label}
          </option>
        ))}
      </datalist>
    </div>
  );
}
