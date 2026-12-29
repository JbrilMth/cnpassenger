"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AuthStepIndicator,
  describeAuthDestination,
  getAuthSteps,
} from "@/components/AuthShell";
import { PhoneFieldGroup } from "@/components/PhoneFieldGroup";
import {
  AlertBanner,
  buttonClass,
  fieldClass,
  FieldError,
} from "@/components/ui/primitives";
import { resolveSafeNextPath } from "@/lib/auth/redirects";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import {
  clearFormDraft,
  hydrateFormDraftOnMount,
  setFormDraft,
} from "@/lib/i18n/form-draft-store";
import { getMessages, type PublicMessages } from "@/lib/i18n/messages";

interface OnboardingProfileFormProps {
  email: string;
  initialRole?: "traveler" | "customer" | null;
  nextPath?: string | null;
  locale?: Locale;
}

type OnboardingErrorKey = keyof PublicMessages["onboarding"]["errors"];

interface OnboardingDraft {
  role: "traveler" | "customer";
  roleChosen: boolean;
  username: string;
  fullName: string;
  phoneCode: string;
  phoneNumber: string;
  whatsappSameAsPhone: boolean;
  whatsappCode: string;
  whatsappNumber: string;
  wechatId: string;
  errorKey: OnboardingErrorKey | null;
  fieldErrorKeys: Record<string, OnboardingErrorKey>;
}

function classifyOnboardingFieldError(
  field: string,
  rawMessage: string
): OnboardingErrorKey | null {
  const lower = rawMessage.toLowerCase();
  if (field === "username") {
    if (lower.includes("taken") || lower.includes("déjà pris")) {
      return "usernameTaken";
    }
    if (lower.includes("at least 3") || lower.includes("au moins 3")) {
      return "usernameTooShort";
    }
    if (lower.includes("32")) return "usernameTooLong";
    return "usernamePattern";
  }
  if (field === "fullName") {
    if (lower.includes("long")) return "fullNameTooLong";
    return "fullNameRequired";
  }
  if (field === "phoneCode") return "phoneCodeInvalid";
  if (field === "phoneNumber") return "phoneNumberInvalid";
  if (field === "whatsappCode") return "whatsappCodeInvalid";
  if (field === "whatsappNumber") return "whatsappNumberInvalid";
  if (field === "wechatId") {
    if (lower.includes("space") || lower.includes("espace")) {
      return "wechatNoSpaces";
    }
    if (lower.includes("64")) return "wechatTooLong";
    return "wechatRequired";
  }
  return null;
}

export function OnboardingProfileForm({
  email,
  initialRole,
  nextPath,
  locale = DEFAULT_LOCALE,
}: OnboardingProfileFormProps) {
  const router = useRouter();
  const t = getMessages(locale).onboarding;
  const authT = getMessages(locale).auth;

  const [role, setRole] = useState<"traveler" | "customer">(
    initialRole ?? "traveler"
  );
  const [roleChosen, setRoleChosen] = useState<boolean>(Boolean(initialRole));
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneCode, setPhoneCode] = useState("+86");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [whatsappSameAsPhone, setWhatsappSameAsPhone] = useState(true);
  const [whatsappCode, setWhatsappCode] = useState("+86");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [wechatId, setWechatId] = useState("");

  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<OnboardingErrorKey | null>(null);
  const [rawError, setRawError] = useState<string | null>(null);
  const [fieldErrorKeys, setFieldErrorKeys] = useState<
    Record<string, OnboardingErrorKey>
  >({});
  const [rawFieldErrors, setRawFieldErrors] = useState<Record<string, string>>(
    {}
  );

  // Restore any in-progress onboarding draft after EN <-> FR language switch
  useEffect(() => {
    return hydrateFormDraftOnMount<OnboardingDraft>("onboarding", (draft) => {
      setRole(draft.role === "customer" ? "customer" : "traveler");
      setRoleChosen(Boolean(draft.roleChosen));
      setUsername(draft.username ?? "");
      setFullName(draft.fullName ?? "");
      setPhoneCode(draft.phoneCode || "+86");
      setPhoneNumber(draft.phoneNumber ?? "");
      setWhatsappSameAsPhone(Boolean(draft.whatsappSameAsPhone));
      setWhatsappCode(draft.whatsappCode || "+86");
      setWhatsappNumber(draft.whatsappNumber ?? "");
      setWechatId(draft.wechatId ?? "");
      setErrorKey(draft.errorKey ?? null);
      setFieldErrorKeys(draft.fieldErrorKeys ?? {});
    });
  }, []);

  // Keep draft strictly in RAM until language switcher click
  useEffect(() => {
    const hasChanges =
      Boolean(username) ||
      Boolean(fullName) ||
      Boolean(phoneNumber) ||
      Boolean(whatsappNumber) ||
      Boolean(wechatId) ||
      phoneCode !== "+86" ||
      !whatsappSameAsPhone ||
      Boolean(errorKey) ||
      Object.keys(fieldErrorKeys).length > 0;

    if (hasChanges) {
      setFormDraft<OnboardingDraft>("onboarding", {
        role,
        roleChosen,
        username,
        fullName,
        phoneCode,
        phoneNumber,
        whatsappSameAsPhone,
        whatsappCode,
        whatsappNumber,
        wechatId,
        errorKey,
        fieldErrorKeys,
      });
    } else {
      clearFormDraft("onboarding");
    }
  }, [
    role,
    roleChosen,
    username,
    fullName,
    phoneCode,
    phoneNumber,
    whatsappSameAsPhone,
    whatsappCode,
    whatsappNumber,
    wechatId,
    errorKey,
    fieldErrorKeys,
  ]);

  const destinationLabel = describeAuthDestination(nextPath, locale);

  function getFieldError(field: string): string | undefined {
    const key = fieldErrorKeys[field];
    if (key) return t.errors[key];
    return rawFieldErrors[field] || undefined;
  }

  const displayedError = errorKey ? t.errors[errorKey] : rawError;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorKey(null);
    setRawError(null);
    setFieldErrorKeys({});
    setRawFieldErrors({});
    setBusy(true);

    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-cnp-locale": locale,
        },
        body: JSON.stringify({
          role,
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

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          setErrorKey("usernameTaken");
        } else if (res.status === 403) {
          setErrorKey("emailNotVerified");
        } else if (res.status === 400 && data?.fieldErrors) {
          setErrorKey("validationFailed");
        } else if (data?.error && locale === "en") {
          setRawError(String(data.error));
        } else {
          setErrorKey("couldNotSave");
        }

        if (data?.fieldErrors) {
          const nextKeys: Record<string, OnboardingErrorKey> = {};
          const nextRaw: Record<string, string> = {};
          for (const [key, list] of Object.entries(
            data.fieldErrors as Record<string, string[]>
          )) {
            if (!list?.[0]) continue;
            const classified = classifyOnboardingFieldError(key, list[0]);
            if (classified) {
              nextKeys[key] = classified;
            } else {
              nextRaw[key] = list[0];
            }
          }
          setFieldErrorKeys(nextKeys);
          setRawFieldErrors(nextRaw);
        }
        return;
      }

      clearFormDraft("onboarding");

      const savedRole = data?.profile?.role as "traveler" | "customer" | "admin";
      if (nextPath) {
        router.push(resolveSafeNextPath(savedRole, nextPath));
      } else if (savedRole === "traveler") {
        router.push("/traveler/apply");
      } else if (savedRole === "customer") {
        router.push("/customer/apply");
      } else {
        router.push(localizePublicPath("/", locale));
      }
      router.refresh();
    } catch {
      setErrorKey("networkError");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-[600px] rounded-xl border border-border bg-surface p-6 sm:p-8"
    >
      <AuthStepIndicator
        steps={getAuthSteps("register", locale)}
        activeStepId="profile"
        locale={locale}
      />

      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          {t.eyebrow}
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">
          {t.heading}
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-ink-muted">
          {t.verifiedEmailPrefix}{" "}
          <span className="font-medium text-ink">{email}</span>.{" "}
          {t.coordinatorOnlyNote}
        </p>
      </div>

      {destinationLabel ? (
        <div className="mb-5 rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-xs font-medium text-ink">
          {t.nextStepPrefix} {destinationLabel}
        </div>
      ) : null}

      {/* Role selector */}
      <div className="mb-6 rounded-lg border border-border bg-canvas p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t.accountTypeLabel}
            </span>
            <p className="text-sm font-semibold text-ink">
              {role === "traveler" ? t.travelerSummary : t.customerSummary}
            </p>
          </div>
          {roleChosen ? (
            <button
              type="button"
              onClick={() => setRoleChosen(false)}
              className="cursor-pointer text-xs font-medium text-ink underline hover:text-accent"
            >
              {t.changeRole}
            </button>
          ) : null}
        </div>

        {!roleChosen ? (
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={role === "traveler"}
              onClick={() => {
                setRole("traveler");
                setRoleChosen(true);
              }}
              className={`min-h-[56px] cursor-pointer rounded-md border px-3 py-2.5 text-left transition-colors duration-150 ${
                role === "traveler"
                  ? "border-accent bg-surface"
                  : "border-border-strong bg-surface/70 hover:border-navy"
              }`}
            >
              <div className="text-sm font-semibold text-ink">
                {authT.register.travelerTitle}
              </div>
              <div className="text-xs text-ink-muted">
                {t.travelerOptionSubtitle}
              </div>
            </button>
            <button
              type="button"
              aria-pressed={role === "customer"}
              onClick={() => {
                setRole("customer");
                setRoleChosen(true);
              }}
              className={`min-h-[56px] cursor-pointer rounded-md border px-3 py-2.5 text-left transition-colors duration-150 ${
                role === "customer"
                  ? "border-accent bg-surface"
                  : "border-border-strong bg-surface/70 hover:border-navy"
              }`}
            >
              <div className="text-sm font-semibold text-ink">
                {authT.register.customerTitle}
              </div>
              <div className="text-xs text-ink-muted">
                {t.customerOptionSubtitle}
              </div>
            </button>
          </div>
        ) : null}
      </div>

      {displayedError ? (
        <AlertBanner tone="error" className="mb-5">
          {displayedError}
        </AlertBanner>
      ) : null}

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="onb-username"
              className="block text-sm font-medium text-ink"
            >
              {t.usernameLabel}
            </label>
            <input
              id="onb-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t.usernamePlaceholder}
              required
              aria-invalid={Boolean(getFieldError("username"))}
              className={`mt-1.5 ${fieldClass({ hasError: Boolean(getFieldError("username")) })}`}
            />
            <p className="mt-1 text-xs text-ink-subtle">{t.usernameHelper}</p>
            <FieldError message={getFieldError("username")} />
          </div>

          <div>
            <label
              htmlFor="onb-fullname"
              className="block text-sm font-medium text-ink"
            >
              {t.fullNameLabel}
            </label>
            <input
              id="onb-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t.fullNamePlaceholder}
              required
              aria-invalid={Boolean(getFieldError("fullName"))}
              className={`mt-1.5 ${fieldClass({ hasError: Boolean(getFieldError("fullName")) })}`}
            />
            <FieldError message={getFieldError("fullName")} />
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
            phoneCode: getFieldError("phoneCode"),
            phoneNumber: getFieldError("phoneNumber"),
            whatsappCode: getFieldError("whatsappCode"),
            whatsappNumber: getFieldError("whatsappNumber"),
          }}
          locale={locale}
        />

        <div>
          <label
            htmlFor="onb-wechat"
            className="block text-sm font-medium text-ink"
          >
            {t.wechatLabel}
          </label>
          <input
            id="onb-wechat"
            type="text"
            value={wechatId}
            onChange={(e) => setWechatId(e.target.value)}
            placeholder={t.wechatPlaceholder}
            required
            aria-invalid={Boolean(getFieldError("wechatId"))}
            className={`mt-1.5 ${fieldClass({ hasError: Boolean(getFieldError("wechatId")) })}`}
          />
          <FieldError message={getFieldError("wechatId")} />
        </div>

        <button
          type="submit"
          disabled={busy}
          className={buttonClass({
            variant: "primary",
            size: "md",
            fullWidth: true,
          })}
        >
          {busy ? t.savingButton : t.saveButton}
        </button>
      </div>
    </form>
  );
}
