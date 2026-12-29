"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PhoneFieldGroup } from "@/components/PhoneFieldGroup";
import {
  AlertBanner,
  buttonClass,
  fieldClass,
  FieldError,
} from "@/components/ui/primitives";
import type { Profile } from "@/db/schema";

export type EditableProfileView = Pick<
  Profile,
  | "email"
  | "role"
  | "username"
  | "fullName"
  | "phoneCode"
  | "phoneNumber"
  | "whatsappSameAsPhone"
  | "whatsappCode"
  | "whatsappNumber"
  | "wechatId"
>;

export function ProfileSettingsForm({
  profile,
}: {
  profile: EditableProfileView;
}) {
  const router = useRouter();
  const [username, setUsername] = useState(profile.username);
  const [fullName, setFullName] = useState(profile.fullName);
  const [phoneCode, setPhoneCode] = useState(profile.phoneCode);
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber);
  const [whatsappSameAsPhone, setWhatsappSameAsPhone] = useState(
    profile.whatsappSameAsPhone
  );
  const [whatsappCode, setWhatsappCode] = useState(profile.whatsappCode);
  const [whatsappNumber, setWhatsappNumber] = useState(profile.whatsappNumber);
  const [wechatId, setWechatId] = useState(profile.wechatId);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    setFieldErrors({});

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          fullName,
          phoneCode,
          phoneNumber,
          whatsappSameAsPhone,
          whatsappCode: whatsappSameAsPhone ? phoneCode : whatsappCode,
          whatsappNumber: whatsappSameAsPhone ? phoneNumber : whatsappNumber,
          wechatId,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error || "Could not update profile.");
        if (body?.fieldErrors) setFieldErrors(body.fieldErrors);
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("Network error while saving changes.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-5 rounded-xl border border-border bg-surface p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">
            Contact profile
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Keep your phone, WhatsApp, and WeChat details current so our team
            can reach you privately.
          </p>
        </div>
        <span className="rounded-md border border-border bg-canvas px-2.5 py-1 text-xs font-medium capitalize text-ink">
          {profile.role}
        </span>
      </div>

      {error ? <AlertBanner tone="error">{error}</AlertBanner> : null}

      {saved ? (
        <AlertBanner tone="success">
          Your contact profile has been updated.
        </AlertBanner>
      ) : null}

      <div>
        <label
          htmlFor="prof-email"
          className="block text-sm font-medium text-ink"
        >
          Email address
        </label>
        <input
          id="prof-email"
          type="email"
          value={profile.email}
          disabled
          className={`mt-1.5 ${fieldClass()}`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="prof-username"
            className="block text-sm font-medium text-ink"
          >
            Username
          </label>
          <input
            id="prof-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            aria-invalid={Boolean(fieldErrors.username?.[0])}
            className={`mt-1.5 ${fieldClass({ hasError: Boolean(fieldErrors.username?.[0]) })}`}
          />
          <FieldError message={fieldErrors.username?.[0]} />
        </div>

        <div>
          <label
            htmlFor="prof-fullname"
            className="block text-sm font-medium text-ink"
          >
            Full name
          </label>
          <input
            id="prof-fullname"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            aria-invalid={Boolean(fieldErrors.fullName?.[0])}
            className={`mt-1.5 ${fieldClass({ hasError: Boolean(fieldErrors.fullName?.[0]) })}`}
          />
          <FieldError message={fieldErrors.fullName?.[0]} />
        </div>
      </div>

      <PhoneFieldGroup
        phoneCode={phoneCode}
        phoneNumber={phoneNumber}
        whatsappSameAsPhone={whatsappSameAsPhone}
        whatsappCode={whatsappCode}
        whatsappNumber={whatsappNumber}
        onPhoneCodeChange={setPhoneCode}
        onPhoneNumberChange={setPhoneNumber}
        onWhatsappSameChange={setWhatsappSameAsPhone}
        onWhatsappCodeChange={setWhatsappCode}
        onWhatsappNumberChange={setWhatsappNumber}
        errors={{
          phoneCode: fieldErrors.phoneCode?.[0],
          phoneNumber: fieldErrors.phoneNumber?.[0],
          whatsappCode: fieldErrors.whatsappCode?.[0],
          whatsappNumber: fieldErrors.whatsappNumber?.[0],
        }}
      />

      <div>
        <label
          htmlFor="prof-wechat"
          className="block text-sm font-medium text-ink"
        >
          WeChat ID
        </label>
        <input
          id="prof-wechat"
          type="text"
          value={wechatId}
          onChange={(e) => setWechatId(e.target.value)}
          required
          aria-invalid={Boolean(fieldErrors.wechatId?.[0])}
          className={`mt-1.5 ${fieldClass({ hasError: Boolean(fieldErrors.wechatId?.[0]) })}`}
        />
        <FieldError message={fieldErrors.wechatId?.[0]} />
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={busy}
          className={buttonClass({ variant: "navy", size: "md" })}
        >
          {busy ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
