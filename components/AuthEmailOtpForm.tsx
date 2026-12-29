"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AuthStepIndicator,
  describeAuthDestination,
  getAuthSteps,
} from "@/components/AuthShell";
import {
  AlertBanner,
  buttonClass,
  fieldClass,
  textLinkClass,
} from "@/components/ui/primitives";
import { authClient, isAuthError } from "@/lib/auth/client-exports";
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

interface AuthEmailOtpFormProps {
  mode: "sign-in" | "register";
  initialRole?: "traveler" | "customer" | null;
  nextPath?: string | null;
  errorBanner?: string | null;
  authConfigured: boolean;
  locale?: Locale;
}

type AuthErrorKey = keyof PublicMessages["auth"]["errors"];
type AuthInfoKey = "codeSent" | "newCodeSent";

interface AuthOtpDraft {
  mode: "sign-in" | "register";
  selectedRole: "traveler" | "customer" | null;
  email: string;
  step: "email" | "code";
  errorKey: AuthErrorKey | null;
  infoKey: AuthInfoKey | null;
}

function classifyOtpErrorKey(rawMessage?: string | null): AuthErrorKey {
  const lower = (rawMessage?.trim() ?? "").toLowerCase();
  if (lower.includes("expired")) {
    return "otpExpired";
  }
  if (
    lower.includes("invalid") ||
    lower.includes("incorrect") ||
    lower.includes("wrong")
  ) {
    return "otpInvalid";
  }
  return "otpFallback";
}

export function AuthEmailOtpForm({
  mode,
  initialRole,
  nextPath,
  errorBanner,
  authConfigured,
  locale = DEFAULT_LOCALE,
}: AuthEmailOtpFormProps) {
  const router = useRouter();
  const t = getMessages(locale).auth;

  const [selectedRole, setSelectedRole] = useState<
    "traveler" | "customer" | null
  >(initialRole ?? null);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busyAction, setBusyAction] = useState<
    "send" | "verify" | "resend" | null
  >(null);
  const [errorKey, setErrorKey] = useState<AuthErrorKey | null>(null);
  const [rawError, setRawError] = useState<string | null>(errorBanner ?? null);
  const [infoKey, setInfoKey] = useState<AuthInfoKey | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);
  const otpRef = useRef<HTMLInputElement>(null);

  const isRegister = mode === "register";
  const busy = busyAction !== null;
  const destinationLabel = describeAuthDestination(nextPath, locale);

  // Restore non-OTP auth form progress after EN <-> FR switch (OTPs are never stored)
  useEffect(() => {
    return hydrateFormDraftOnMount<AuthOtpDraft>("auth-otp", (draft) => {
      if (draft.mode !== mode) return;
      if (draft.selectedRole) setSelectedRole(draft.selectedRole);
      if (draft.email) setEmail(draft.email);
      if (draft.step === "code") setStep("code");
      if (draft.errorKey) {
        setErrorKey(draft.errorKey);
        setRawError(null);
      }
      if (draft.infoKey) setInfoKey(draft.infoKey);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep non-OTP progress in RAM only (OTPs never leave React component state)
  useEffect(() => {
    if (email || step === "code" || errorKey || infoKey || selectedRole !== (initialRole ?? null)) {
      setFormDraft<AuthOtpDraft>("auth-otp", {
        mode,
        selectedRole,
        email,
        step,
        errorKey,
        infoKey,
      });
    } else {
      clearFormDraft("auth-otp");
    }
  }, [mode, selectedRole, email, step, errorKey, infoKey, initialRole]);

  useEffect(() => {
    if (step === "code") {
      otpRef.current?.focus();
    }
  }, [step]);

  const displayedError = errorKey ? t.errors[errorKey] : rawError;
  const displayedInfo =
    infoKey === "codeSent"
      ? `${t.codeSentPrefix} ${email}.`
      : infoKey === "newCodeSent"
        ? `${t.newCodeSentPrefix} ${email}.`
        : null;

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setErrorKey(null);
    setRawError(null);
    setInfoKey(null);

    if (isRegister && !selectedRole) {
      setErrorKey("chooseRoleBeforeContinuing");
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorKey("emailRequired");
      emailRef.current?.focus();
      return;
    }

    setBusyAction("send");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: trimmedEmail,
        type: "sign-in",
      });
      if (result?.error) {
        if (locale === "fr") {
          setErrorKey("couldNotSendCode");
        } else {
          setRawError(result.error.message || t.errors.couldNotSendCode);
        }
        return;
      }
      setEmail(trimmedEmail);
      setStep("code");
      setInfoKey("codeSent");
    } catch (err) {
      if (isAuthError(err)) {
        if (locale === "fr") {
          setErrorKey("couldNotSendCode");
        } else {
          setRawError(err.message || t.errors.couldNotSendCode);
        }
      } else {
        setErrorKey("authServiceUnreachable");
      }
    } finally {
      setBusyAction(null);
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setErrorKey(null);
    setRawError(null);
    setInfoKey(null);

    const code = otp.trim();
    if (!code) {
      setErrorKey("otpRequired");
      otpRef.current?.focus();
      return;
    }

    setBusyAction("verify");
    try {
      const result = await authClient.signIn.emailOtp({
        email: email.trim().toLowerCase(),
        otp: code,
      });

      if (result?.error) {
        setErrorKey(classifyOtpErrorKey(result.error.message));
        otpRef.current?.focus();
        return;
      }

      const meRes = await fetch("/api/profile", {
        cache: "no-store",
        headers: { "x-cnp-locale": locale },
      });
      if (meRes.status === 403) {
        setErrorKey("deactivatedAccount");
        await authClient.signOut().catch(() => {});
        return;
      }

      clearFormDraft("auth-otp");

      if (meRes.ok) {
        const data = (await meRes.json()) as {
          profile: { role: "traveler" | "customer" | "admin" } | null;
        };
        if (data.profile) {
          router.push(resolveSafeNextPath(data.profile.role, nextPath));
          router.refresh();
          return;
        }
      }

      const params = new URLSearchParams();
      if (selectedRole) params.set("role", selectedRole);
      if (nextPath) params.set("next", nextPath);
      const onboardingPath = localizePublicPath(
        `/onboarding${params.toString() ? `?${params.toString()}` : ""}`,
        locale
      );
      router.push(onboardingPath);
      router.refresh();
    } catch (err) {
      if (isAuthError(err)) {
        setErrorKey(classifyOtpErrorKey(err.message));
      } else {
        setErrorKey("verificationFailed");
      }
      otpRef.current?.focus();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleResend() {
    setErrorKey(null);
    setRawError(null);
    setInfoKey(null);
    setBusyAction("resend");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: email.trim().toLowerCase(),
        type: "sign-in",
      });
      if (result?.error) {
        if (locale === "fr") {
          setErrorKey("couldNotResendCode");
        } else {
          setRawError(result.error.message || t.errors.couldNotResendCode);
        }
      } else {
        setInfoKey("newCodeSent");
        otpRef.current?.focus();
      }
    } catch {
      setErrorKey("couldNotResendCode");
    } finally {
      setBusyAction(null);
    }
  }

  const switchParams = new URLSearchParams();
  if (selectedRole) switchParams.set("role", selectedRole);
  if (nextPath) switchParams.set("next", nextPath);
  const switchQs = switchParams.toString()
    ? `?${switchParams.toString()}`
    : "";

  const signInHref = localizePublicPath(`/auth/sign-in${switchQs}`, locale);
  const registerHref = localizePublicPath(`/auth/register${switchQs}`, locale);

  return (
    <div className="w-full max-w-[460px] rounded-xl border border-border bg-surface p-6 sm:p-8">
      <AuthStepIndicator
        steps={getAuthSteps(mode, locale)}
        activeStepId={step}
        locale={locale}
      />

      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          {isRegister ? t.register.eyebrow : t.signIn.eyebrow}
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">
          {isRegister ? t.register.heading : t.signIn.heading}
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-ink-muted">
          {isRegister ? t.register.subtitle : t.signIn.subtitle}
        </p>
      </div>

      {destinationLabel ? (
        <div className="mb-5 rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-xs font-medium text-ink">
          {destinationLabel}
        </div>
      ) : null}

      {!authConfigured ? (
        <AlertBanner tone="warning" className="mb-5 text-xs">
          {t.authUnavailableBanner}
        </AlertBanner>
      ) : null}

      {isRegister ? (
        <div className="mb-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink">
              {t.register.accountRoleLabel}
            </span>
            {initialRole ? (
              <span className="text-xs text-ink-subtle">
                {t.register.preselectedBadge}
              </span>
            ) : null}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              aria-pressed={selectedRole === "traveler"}
              onClick={() => {
                setSelectedRole("traveler");
                if (errorKey === "chooseRoleBeforeContinuing") setErrorKey(null);
              }}
              className={`min-h-[60px] cursor-pointer rounded-md border px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                selectedRole === "traveler"
                  ? "border-accent bg-accent-tint text-ink"
                  : "border-border-strong bg-surface-subtle text-ink-muted hover:border-navy"
              }`}
            >
              <div className="text-sm font-semibold text-ink">
                {t.register.travelerTitle}
              </div>
              <div className="mt-0.5 text-xs text-ink-muted">
                {t.register.travelerSubtitle}
              </div>
            </button>

            <button
              type="button"
              aria-pressed={selectedRole === "customer"}
              onClick={() => {
                setSelectedRole("customer");
                if (errorKey === "chooseRoleBeforeContinuing") setErrorKey(null);
              }}
              className={`min-h-[60px] cursor-pointer rounded-md border px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                selectedRole === "customer"
                  ? "border-accent bg-accent-tint text-ink"
                  : "border-border-strong bg-surface-subtle text-ink-muted hover:border-navy"
              }`}
            >
              <div className="text-sm font-semibold text-ink">
                {t.register.customerTitle}
              </div>
              <div className="mt-0.5 text-xs text-ink-muted">
                {t.register.customerSubtitle}
              </div>
            </button>
          </div>
        </div>
      ) : selectedRole ? (
        <div className="mb-5 rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-xs text-ink">
          {t.continuingAsPrefix}{" "}
          <span className="font-semibold">
            {selectedRole === "traveler"
              ? t.roleWordTraveler
              : t.roleWordCustomer}
          </span>
          .
        </div>
      ) : null}

      {displayedError ? (
        <AlertBanner tone="error" className="mb-4">
          {displayedError}
        </AlertBanner>
      ) : null}

      {displayedInfo ? (
        <AlertBanner tone="info" className="mb-4">
          {displayedInfo}
        </AlertBanner>
      ) : null}

      {step === "email" ? (
        <form onSubmit={handleSendCode} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="auth-email"
              className="block text-sm font-medium text-ink"
            >
              {t.emailLabel}
            </label>
            <input
              ref={emailRef}
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorKey === "emailRequired") setErrorKey(null);
              }}
              placeholder={t.emailPlaceholder}
              required
              className={`mt-1.5 ${fieldClass()}`}
            />
          </div>

          <button
            type="submit"
            disabled={busy || !authConfigured}
            className={buttonClass({
              variant: "primary",
              size: "md",
              fullWidth: true,
            })}
          >
            {busyAction === "send" ? t.sendingCodeButton : t.sendCodeButton}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyCode} noValidate className="space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="auth-otp"
                className="block text-sm font-medium text-ink"
              >
                {t.otpLabel}
              </label>
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setErrorKey(null);
                  setRawError(null);
                  setInfoKey(null);
                }}
                className="cursor-pointer text-xs font-medium text-ink-muted underline hover:text-ink"
              >
                {t.changeEmailButton}
              </button>
            </div>
            <input
              ref={otpRef}
              id="auth-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value);
                if (errorKey === "otpRequired") setErrorKey(null);
              }}
              placeholder={t.otpPlaceholder}
              required
              className={`mt-1.5 font-mono text-base tracking-widest placeholder:font-sans placeholder:text-sm placeholder:tracking-normal ${fieldClass({ tabular: true })}`}
            />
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
            {busyAction === "verify" ? t.verifyingButton : t.verifyButton}
          </button>

          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={handleResend}
              disabled={busy}
              className="inline-flex min-h-[36px] cursor-pointer items-center text-xs font-semibold text-ink underline decoration-accent/70 underline-offset-4 hover:text-accent disabled:opacity-50"
            >
              {busyAction === "resend" ? t.resendingButton : t.resendButton}
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 border-t border-border pt-4 text-center text-sm text-ink-muted">
        {isRegister ? (
          <>
            {t.register.switchPrompt}{" "}
            <Link href={signInHref} className={textLinkClass}>
              {t.register.switchLink}
            </Link>
          </>
        ) : (
          <>
            {t.signIn.switchPrompt}{" "}
            <Link href={registerHref} className={textLinkClass}>
              {t.signIn.switchLink}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
