"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AuthStepIndicator,
  describeAuthDestination,
  REGISTER_STEPS,
  SIGN_IN_STEPS,
} from "@/components/AuthShell";
import {
  AlertBanner,
  buttonClass,
  fieldClass,
  textLinkClass,
} from "@/components/ui/primitives";
import { authClient, isAuthError } from "@/lib/auth/client-exports";
import { resolveSafeNextPath } from "@/lib/auth/redirects";

interface AuthEmailOtpFormProps {
  mode: "sign-in" | "register";
  initialRole?: "traveler" | "customer" | null;
  nextPath?: string | null;
  errorBanner?: string | null;
  authConfigured: boolean;
}

function formatOtpErrorMessage(rawMessage?: string | null): string {
  const msg = rawMessage?.trim() ?? "";
  const lower = msg.toLowerCase();
  if (lower.includes("expired")) {
    return "This verification code has expired. Request a new code below.";
  }
  if (lower.includes("invalid") || lower.includes("incorrect") || lower.includes("wrong")) {
    return "That verification code doesn’t match. Check the latest email or request a new code.";
  }
  return msg || "Invalid or expired verification code. Please try again or request a new code.";
}

export function AuthEmailOtpForm({
  mode,
  initialRole,
  nextPath,
  errorBanner,
  authConfigured,
}: AuthEmailOtpFormProps) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<
    "traveler" | "customer" | null
  >(initialRole ?? null);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busyAction, setBusyAction] = useState<
    "send" | "verify" | "resend" | null
  >(null);
  const [error, setError] = useState<string | null>(errorBanner ?? null);
  const [info, setInfo] = useState<string | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);
  const otpRef = useRef<HTMLInputElement>(null);

  const isRegister = mode === "register";
  const busy = busyAction !== null;
  const destinationLabel = describeAuthDestination(nextPath);

  useEffect(() => {
    if (step === "code") {
      otpRef.current?.focus();
    }
  }, [step]);

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (isRegister && !selectedRole) {
      setError("Please choose Traveler or Customer before continuing.");
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setError("Email address is required.");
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
        setError(result.error.message || "Could not send verification code.");
        return;
      }
      setEmail(trimmedEmail);
      setStep("code");
      setInfo(`We sent a 6-digit verification code to ${trimmedEmail}.`);
    } catch (err) {
      if (isAuthError(err)) {
        setError(err.message || "Could not send verification code.");
      } else {
        setError("Unable to reach the authentication service. Please try again.");
      }
    } finally {
      setBusyAction(null);
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const code = otp.trim();
    if (!code) {
      setError("Enter the verification code sent to your email.");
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
        setError(formatOtpErrorMessage(result.error.message));
        otpRef.current?.focus();
        return;
      }

      const meRes = await fetch("/api/profile", { cache: "no-store" });
      if (meRes.status === 403) {
        const body = await meRes.json().catch(() => null);
        setError(body?.error || "Your account has been deactivated.");
        await authClient.signOut().catch(() => {});
        return;
      }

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
      router.push(
        `/onboarding${params.toString() ? `?${params.toString()}` : ""}`
      );
      router.refresh();
    } catch (err) {
      if (isAuthError(err)) {
        setError(formatOtpErrorMessage(err.message));
      } else {
        setError("Verification failed. Please try again.");
      }
      otpRef.current?.focus();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleResend() {
    setError(null);
    setInfo(null);
    setBusyAction("resend");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: email.trim().toLowerCase(),
        type: "sign-in",
      });
      if (result?.error) {
        setError(result.error.message || "Could not resend verification code.");
      } else {
        setInfo(`A new verification code has been sent to ${email}.`);
        otpRef.current?.focus();
      }
    } catch {
      setError("Could not resend verification code. Please try again.");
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

  return (
    <div className="w-full max-w-[460px] rounded-xl border border-border bg-surface p-6 sm:p-8">
      <AuthStepIndicator
        steps={isRegister ? REGISTER_STEPS : SIGN_IN_STEPS}
        activeStepId={step}
      />

      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          {isRegister ? "Registration" : "Sign in"}
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">
          {isRegister ? "Create your account" : "Sign in to CNPassengers"}
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-ink-muted">
          {isRegister
            ? "Verify your email with a one-time code, then add your private contact details."
            : "Enter your email address to receive a one-time sign-in code."}
        </p>
      </div>

      {destinationLabel ? (
        <div className="mb-5 rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-xs font-medium text-ink">
          {destinationLabel}
        </div>
      ) : null}

      {!authConfigured ? (
        <AlertBanner tone="warning" className="mb-5 text-xs">
          Authentication is not configured in this environment yet. Set{" "}
          <code className="font-mono">NEON_AUTH_BASE_URL</code> and{" "}
          <code className="font-mono">NEON_AUTH_COOKIE_SECRET</code> in{" "}
          <code className="font-mono">.env.local</code>.
        </AlertBanner>
      ) : null}

      {isRegister ? (
        <div className="mb-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink">Account role</span>
            {initialRole ? (
              <span className="text-xs text-ink-subtle">Pre-selected</span>
            ) : null}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              aria-pressed={selectedRole === "traveler"}
              onClick={() => setSelectedRole("traveler")}
              className={`min-h-[60px] cursor-pointer rounded-md border px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                selectedRole === "traveler"
                  ? "border-accent bg-accent-tint text-ink"
                  : "border-border-strong bg-surface-subtle text-ink-muted hover:border-navy"
              }`}
            >
              <div className="text-sm font-semibold text-ink">Traveler</div>
              <div className="mt-0.5 text-xs text-ink-muted">
                Offer spare kilos
              </div>
            </button>

            <button
              type="button"
              aria-pressed={selectedRole === "customer"}
              onClick={() => setSelectedRole("customer")}
              className={`min-h-[60px] cursor-pointer rounded-md border px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                selectedRole === "customer"
                  ? "border-accent bg-accent-tint text-ink"
                  : "border-border-strong bg-surface-subtle text-ink-muted hover:border-navy"
              }`}
            >
              <div className="text-sm font-semibold text-ink">Customer</div>
              <div className="mt-0.5 text-xs text-ink-muted">Send an item</div>
            </button>
          </div>
        </div>
      ) : selectedRole ? (
        <div className="mb-5 rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-xs text-ink">
          Continuing as{" "}
          <span className="font-semibold capitalize">{selectedRole}</span>.
        </div>
      ) : null}

      {error ? (
        <AlertBanner tone="error" className="mb-4">
          {error}
        </AlertBanner>
      ) : null}

      {info ? (
        <AlertBanner tone="info" className="mb-4">
          {info}
        </AlertBanner>
      ) : null}

      {step === "email" ? (
        <form onSubmit={handleSendCode} className="space-y-4">
          <div>
            <label
              htmlFor="auth-email"
              className="block text-sm font-medium text-ink"
            >
              Email address
            </label>
            <input
              ref={emailRef}
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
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
            {busyAction === "send" ? "Sending code…" : "Send verification code"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyCode} className="space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="auth-otp"
                className="block text-sm font-medium text-ink"
              >
                Email verification code
              </label>
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setError(null);
                  setInfo(null);
                }}
                className="cursor-pointer text-xs font-medium text-ink-muted underline hover:text-ink"
              >
                Change email
              </button>
            </div>
            <input
              ref={otpRef}
              id="auth-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6-digit code"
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
            {busyAction === "verify" ? "Verifying…" : "Verify and continue"}
          </button>

          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={handleResend}
              disabled={busy}
              className="inline-flex min-h-[36px] cursor-pointer items-center text-xs font-semibold text-ink underline decoration-accent/70 underline-offset-4 hover:text-accent disabled:opacity-50"
            >
              {busyAction === "resend"
                ? "Sending a new code…"
                : "Resend verification code"}
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 border-t border-border pt-4 text-center text-sm text-ink-muted">
        {isRegister ? (
          <>
            Already have an account?{" "}
            <Link href={`/auth/sign-in${switchQs}`} className={textLinkClass}>
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to CNPassengers?{" "}
            <Link href={`/auth/register${switchQs}`} className={textLinkClass}>
              Create an account
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
