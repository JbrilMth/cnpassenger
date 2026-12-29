import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthEmailOtpForm } from "@/components/AuthEmailOtpForm";
import { AuthShell } from "@/components/AuthShell";
import { resolveSafeNextPath } from "@/lib/auth/redirects";
import { isNeonAuthConfigured } from "@/lib/auth/server";
import { getAuthContext } from "@/lib/auth/session";

async function RegisterContent({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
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

  return (
    <AuthEmailOtpForm
      mode="register"
      initialRole={initialRole}
      nextPath={params.next ?? null}
      authConfigured={authConfigured}
    />
  );
}

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  return (
    <AuthShell>
      <Suspense
        fallback={<div className="text-sm text-ink-muted">Loading registration…</div>}
      >
        <RegisterContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
