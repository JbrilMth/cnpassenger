import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "@/components/AuthShell";
import { OnboardingProfileForm } from "@/components/OnboardingProfileForm";
import { SignOutButton } from "@/components/SignOutButton";
import { resolveSafeNextPath } from "@/lib/auth/redirects";
import { requireAuthenticatedContext } from "@/lib/auth/session";

async function OnboardingContent({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  const params = await searchParams;
  const currentParams = new URLSearchParams();
  if (params.role === "traveler" || params.role === "customer") {
    currentParams.set("role", params.role);
  }
  if (params.next) {
    currentParams.set("next", params.next);
  }
  const onboardingUrl = `/onboarding${currentParams.toString() ? `?${currentParams.toString()}` : ""}`;
  const ctx = await requireAuthenticatedContext(onboardingUrl);

  if (ctx.profile) {
    if (ctx.profile.status !== "active") {
      redirect("/auth/sign-in?error=deactivated");
    }
    redirect(resolveSafeNextPath(ctx.profile.role, params.next));
  }

  const initialRole =
    params.role === "traveler" || params.role === "customer"
      ? params.role
      : null;

  return (
    <OnboardingProfileForm
      email={ctx.user.email}
      initialRole={initialRole}
      nextPath={params.next ?? null}
    />
  );
}

export default function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  return (
    <AuthShell headerRight={<SignOutButton />}>
      <Suspense
        fallback={
          <div className="text-sm text-ink-muted">Loading profile setup…</div>
        }
      >
        <OnboardingContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
