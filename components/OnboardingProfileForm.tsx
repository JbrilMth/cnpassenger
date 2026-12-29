"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AuthStepIndicator,
  describeAuthDestination,
  REGISTER_STEPS,
} from "@/components/AuthShell";
import { PhoneFieldGroup } from "@/components/PhoneFieldGroup";
import {
  AlertBanner,
  buttonClass,
  fieldClass,
  FieldError,
} from "@/components/ui/primitives";
import { resolveSafeNextPath } from "@/lib/auth/redirects";

interface OnboardingProfileFormProps {
  email: string;
  initialRole?: "traveler" | "customer" | null;
  nextPath?: string | null;
}

export function OnboardingProfileForm({
  email,
  initialRole,
  nextPath,
}: OnboardingProfileFormProps) {
  const router = useRouter();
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
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const destinationLabel = describeAuthDestination(nextPath);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setBusy(true);

    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
        setError(data?.error || "Could not save profile.");
        if (data?.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        return;
      }

      const savedRole = data?.profile?.role as "traveler" | "customer" | "admin";
      if (nextPath) {
        router.push(resolveSafeNextPath(savedRole, nextPath));
      } else if (savedRole === "traveler") {
        router.push("/traveler/apply");
      } else if (savedRole === "customer") {
        router.push("/customer/apply");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch {
      setError("Network error while saving your profile. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-[600px] rounded-xl border border-border bg-surface p-6 sm:p-8"
    >
      <AuthStepIndicator steps={REGISTER_STEPS} activeStepId="profile" />

      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Complete profile
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">
          Your private contact details
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-ink-muted">
          Verified email: <span className="font-medium text-ink">{email}</span>.
          Only the CNPassengers coordinator sees these details.
        </p>
      </div>

      {destinationLabel ? (
        <div className="mb-5 rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-xs font-medium text-ink">
          Next step: {destinationLabel}
        </div>
      ) : null}

      {/* Role selector */}
      <div className="mb-6 rounded-lg border border-border bg-canvas p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Account type
            </span>
            <p className="text-sm font-semibold text-ink">
              {role === "traveler"
                ? "Traveler — Offer suitcase space"
                : "Customer — Send an item"}
            </p>
          </div>
          {roleChosen ? (
            <button
              type="button"
              onClick={() => setRoleChosen(false)}
              className="cursor-pointer text-xs font-medium text-ink underline hover:text-accent"
            >
              Change role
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
              <div className="text-sm font-semibold text-ink">Traveler</div>
              <div className="text-xs text-ink-muted">
                Offer spare suitcase kilos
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
              <div className="text-sm font-semibold text-ink">Customer</div>
              <div className="text-xs text-ink-muted">Send an item</div>
            </button>
          </div>
        ) : null}
      </div>

      {error ? (
        <AlertBanner tone="error" className="mb-5">
          {error}
        </AlertBanner>
      ) : null}

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="onb-username"
              className="block text-sm font-medium text-ink"
            >
              Username
            </label>
            <input
              id="onb-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g., amina.travel"
              required
              aria-invalid={Boolean(fieldErrors.username?.[0])}
              className={`mt-1.5 ${fieldClass({ hasError: Boolean(fieldErrors.username?.[0]) })}`}
            />
            <p className="mt-1 text-xs text-ink-subtle">
              Unique identifier (letters, numbers, ., _, -).
            </p>
            <FieldError message={fieldErrors.username?.[0]} />
          </div>

          <div>
            <label
              htmlFor="onb-fullname"
              className="block text-sm font-medium text-ink"
            >
              Full name
            </label>
            <input
              id="onb-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your legal or preferred full name"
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
            htmlFor="onb-wechat"
            className="block text-sm font-medium text-ink"
          >
            WeChat ID
          </label>
          <input
            id="onb-wechat"
            type="text"
            value={wechatId}
            onChange={(e) => setWechatId(e.target.value)}
            placeholder="Your WeChat ID (no spaces)"
            required
            aria-invalid={Boolean(fieldErrors.wechatId?.[0])}
            className={`mt-1.5 ${fieldClass({ hasError: Boolean(fieldErrors.wechatId?.[0]) })}`}
          />
          <FieldError message={fieldErrors.wechatId?.[0]} />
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
          {busy ? "Saving profile…" : "Save and continue"}
        </button>
      </div>
    </form>
  );
}
