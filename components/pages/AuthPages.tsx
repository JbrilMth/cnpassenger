import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthEmailOtpForm } from "@/components/AuthEmailOtpForm";
import { AuthShell } from "@/components/AuthShell";
import { OnboardingProfileForm } from "@/components/OnboardingProfileForm";
import { SignOutButton } from "@/components/SignOutButton";
import {
  buildCustomerApplyPath,
  resolveSafeNextPath,
} from "@/lib/auth/redirects";
import { isNeonAuthConfigured } from "@/lib/auth/server";
import { getAuthContext, getHomePathForRole } from "@/lib/auth/session";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

async function SignInContent({
  searchParams,
  locale,
}: {
  searchParams: Promise<{ role?: string; next?: string; error?: string }>;
  locale: Locale;
}) {
  const params = await searchParams;
  const authConfigured = isNeonAuthConfigured();
  const t = getMessages(locale).auth;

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
      localizePublicPath(
        `/onboarding${onboardingParams.toString() ? `?${onboardingParams.toString()}` : ""}`,
        locale
      )
    );
  }

  const initialRole =
    params.role === "traveler" || params.role === "customer"
      ? params.role
      : null;

  const errorBanner =
    params.error === "deactivated" ? t.errors.deactivatedAccount : null;

  return (
    <AuthEmailOtpForm
      mode="sign-in"
      initialRole={initialRole}
      nextPath={params.next ?? null}
      errorBanner={errorBanner}
      authConfigured={authConfigured}
      locale={locale}
    />
  );
}

export function SignInPageView({
  searchParams,
  locale = DEFAULT_LOCALE,
}: {
  searchParams: Promise<{ role?: string; next?: string; error?: string }>;
  locale?: Locale;
}) {
  const t = getMessages(locale).auth.signIn;
  return (
    <AuthShell locale={locale}>
      <Suspense
        fallback={<div className="text-sm text-ink-muted">{t.loading}</div>}
      >
        <SignInContent searchParams={searchParams} locale={locale} />
      </Suspense>
    </AuthShell>
  );
}

async function RegisterContent({
  searchParams,
  locale,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
  locale: Locale;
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
      localizePublicPath(
        `/onboarding${onboardingParams.toString() ? `?${onboardingParams.toString()}` : ""}`,
        locale
      )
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
      locale={locale}
    />
  );
}

export function RegisterPageView({
  searchParams,
  locale = DEFAULT_LOCALE,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
  locale?: Locale;
}) {
  const t = getMessages(locale).auth.register;
  return (
    <AuthShell locale={locale}>
      <Suspense
        fallback={<div className="text-sm text-ink-muted">{t.loading}</div>}
      >
        <RegisterContent searchParams={searchParams} locale={locale} />
      </Suspense>
    </AuthShell>
  );
}

async function OnboardingContent({
  searchParams,
  locale,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
  locale: Locale;
}) {
  const params = await searchParams;
  const currentParams = new URLSearchParams();
  if (params.role === "traveler" || params.role === "customer") {
    currentParams.set("role", params.role);
  }
  if (params.next) {
    currentParams.set("next", params.next);
  }
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect(
      localizePublicPath(
        `/auth/sign-in${currentParams.toString() ? `?${currentParams.toString()}` : ""}`,
        locale
      )
    );
  }

  if (ctx.profile) {
    if (ctx.profile.status !== "active") {
      redirect(localizePublicPath("/auth/sign-in?error=deactivated", locale));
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
      locale={locale}
    />
  );
}

export function OnboardingPageView({
  searchParams,
  locale = DEFAULT_LOCALE,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
  locale?: Locale;
}) {
  const t = getMessages(locale).onboarding;
  return (
    <AuthShell locale={locale} headerRight={<SignOutButton locale={locale} />}>
      <Suspense
        fallback={<div className="text-sm text-ink-muted">{t.loading}</div>}
      >
        <OnboardingContent searchParams={searchParams} locale={locale} />
      </Suspense>
    </AuthShell>
  );
}

async function CustomerEntryRedirect({
  searchParams,
  locale,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
  locale: Locale;
}) {
  const params = await searchParams;
  const targetPath = buildCustomerApplyPath(params.from, params.to);
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect(
      localizePublicPath(
        `/auth/register?role=customer&next=${encodeURIComponent(targetPath)}`,
        locale
      )
    );
  }
  if (!ctx.profile) {
    redirect(
      localizePublicPath(
        `/onboarding?role=customer&next=${encodeURIComponent(targetPath)}`,
        locale
      )
    );
  }
  if (ctx.profile.status !== "active") {
    redirect(localizePublicPath("/auth/sign-in?error=deactivated", locale));
  }
  if (ctx.profile.role === "customer") {
    redirect(targetPath);
  }
  redirect(getHomePathForRole(ctx.profile.role));
  return null;
}

export function ApplyCustomerEntryPageView({
  searchParams,
  locale = DEFAULT_LOCALE,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
  locale?: Locale;
}) {
  const t = getMessages(locale).auth;
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F6F1] text-sm text-[#4B616E]">
          {t.openingDeliveryRequest}
        </div>
      }
    >
      <CustomerEntryRedirect searchParams={searchParams} locale={locale} />
    </Suspense>
  );
}

async function TravelerEntryRedirect({ locale }: { locale: Locale }) {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect(
      localizePublicPath(
        "/auth/register?role=traveler&next=%2Ftraveler%2Fapply",
        locale
      )
    );
  }
  if (!ctx.profile) {
    redirect(
      localizePublicPath(
        "/onboarding?role=traveler&next=%2Ftraveler%2Fapply",
        locale
      )
    );
  }
  if (ctx.profile.status !== "active") {
    redirect(localizePublicPath("/auth/sign-in?error=deactivated", locale));
  }
  if (ctx.profile.role === "traveler") {
    redirect("/traveler/apply");
  }
  redirect(getHomePathForRole(ctx.profile.role));
  return null;
}

export function ApplyTravelerEntryPageView({
  locale = DEFAULT_LOCALE,
}: {
  locale?: Locale;
}) {
  const t = getMessages(locale).auth;
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F6F1] text-sm text-[#4B616E]">
          {t.openingTravelerApplication}
        </div>
      }
    >
      <TravelerEntryRedirect locale={locale} />
    </Suspense>
  );
}
