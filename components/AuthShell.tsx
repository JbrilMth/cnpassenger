import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export interface AuthStep {
  id: string;
  label: string;
}

export const REGISTER_STEPS: readonly AuthStep[] = [
  { id: "email", label: "Email" },
  { id: "code", label: "Verify code" },
  { id: "profile", label: "Profile" },
];

export const SIGN_IN_STEPS: readonly AuthStep[] = [
  { id: "email", label: "Email" },
  { id: "code", label: "Verify code" },
];

export function getAuthSteps(
  mode: "sign-in" | "register",
  locale: Locale = DEFAULT_LOCALE
): readonly AuthStep[] {
  const steps = getMessages(locale).auth.steps;
  if (mode === "register") {
    return [
      { id: "email", label: steps.email },
      { id: "code", label: steps.verifyCode },
      { id: "profile", label: steps.profile },
    ];
  }
  return [
    { id: "email", label: steps.email },
    { id: "code", label: steps.verifyCode },
  ];
}

export function describeAuthDestination(
  nextPath?: string | null,
  locale: Locale = DEFAULT_LOCALE
): string | null {
  if (!nextPath) return null;
  const d = getMessages(locale).auth.destinations;

  if (nextPath.startsWith("/customer/apply")) {
    const queryIdx = nextPath.indexOf("?");
    if (queryIdx !== -1) {
      const sp = new URLSearchParams(nextPath.slice(queryIdx + 1));
      const from = sp.get("from")?.trim().toUpperCase();
      const to = sp.get("to")?.trim().toUpperCase();
      if (from && to) {
        return `${d.deliveryWithRoutePrefix} (${from} → ${to})`;
      }
    }
    return d.delivery;
  }
  if (nextPath.startsWith("/traveler/apply")) {
    return d.addTrip;
  }
  if (nextPath.startsWith("/customer")) {
    return d.myRequests;
  }
  if (nextPath.startsWith("/traveler")) {
    return d.myTrips;
  }
  if (nextPath.startsWith("/profile")) {
    return d.contactProfile;
  }
  return null;
}

export function AuthStepIndicator({
  steps,
  activeStepId,
  locale = DEFAULT_LOCALE,
}: {
  steps: readonly AuthStep[];
  activeStepId: string;
  locale?: Locale;
}) {
  const activeIdx = Math.max(
    0,
    steps.findIndex((s) => s.id === activeStepId)
  );
  const navLabel = getMessages(locale).auth.stepsNavLabel;

  return (
    <nav aria-label={navLabel} className="mb-6">
      <ol className="flex items-center gap-2 text-xs">
        {steps.map((step, index) => {
          const isActive = index === activeIdx;
          const isDone = index < activeIdx;
          return (
            <li
              key={step.id}
              aria-current={isActive ? "step" : undefined}
              className="flex min-w-0 flex-1 items-center gap-1.5"
            >
              <span
                className={`tabular-nums inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors duration-150 ${
                  isActive
                    ? "border-accent bg-accent text-white"
                    : isDone
                      ? "border-navy bg-navy text-white"
                      : "border-border-strong bg-canvas text-ink-muted"
                }`}
              >
                {index + 1}
              </span>
              <span
                className={`truncate ${
                  isActive
                    ? "font-semibold text-ink"
                    : isDone
                      ? "font-medium text-ink"
                      : "text-ink-subtle"
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function AuthShell({
  headerRight,
  locale = DEFAULT_LOCALE,
  children,
}: {
  headerRight?: ReactNode;
  locale?: Locale;
  children: ReactNode;
}) {
  const navT = getMessages(locale).nav;
  const homeHref = localizePublicPath("/", locale);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="border-b border-border bg-canvas">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6 sm:py-3.5 lg:px-8">
          <Link
            href={homeHref}
            className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <BrandLogo
              size="md"
              priority
              className="!w-[116px] sm:!w-[152px]"
            />
          </Link>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <LanguageSwitcher locale={locale} compact />
            {headerRight ?? (
              <Link
                href={homeHref}
                className="inline-flex min-h-[40px] items-center whitespace-nowrap text-xs font-medium text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:min-h-[44px] sm:text-sm"
              >
                {navT.backToHomepage}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-6 sm:py-12">
        {children}
      </main>
    </div>
  );
}
