import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthEmailOtpForm } from "@/components/AuthEmailOtpForm";
import { AuthShell } from "@/components/AuthShell";
import { resolveSafeNextPath } from "@/lib/auth/redirects";
import { isNeonAuthConfigured } from "@/lib/auth/server";
import { getAuthContext } from "@/lib/auth/session";

async function SignInContent({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const authConfigured = isNeonAuthConfigured();

  const ctx = await getAuthContext();
  if (ctx?.profile && ctx.profile.status === "active") {
    redirect(resolveSafeNextPath(ctx.profile.role, params.next));
  }
  if (ctx && !ctx.profile) {
    const onboardingParams = new URLSearchParams();
    if (params.role === "traveler" || params.role === "customer") {
      onboardingParams.set("role", params.role);
    }
    if (params.next) {
      onboardingParams.set("next", params.next);
    }
    redirect(
      `/onboarding${onboardingParams.toString() ? `?${onboardingParams.toString()}` : ""}`
    );
  }

  const initialRole =
    params.role === "traveler" || params.role === "customer"
      ? params.role
      : null;

  const errorBanner =
    params.error === "deactivated"
      ? "Your account has been deactivated. Contact CNPassengers support if you need access restored."
      : null;

  return (
    <AuthEmailOtpForm
      mode="sign-in"
      initialRole={initialRole}
      nextPath={params.next ?? null}
      errorBanner={errorBanner}
      authConfigured={authConfigured}
    />
  );
}

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string; error?: string }>;
}) {
  return (
    <AuthShell>
      <Suspense
        fallback={<div className="text-sm text-ink-muted">Loading sign-in…</div>}
      >
        <SignInContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
