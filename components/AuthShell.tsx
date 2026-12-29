import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/BrandLogo";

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

export function describeAuthDestination(nextPath?: string | null): string | null {
  if (!nextPath) return null;
  if (nextPath.startsWith("/customer/apply")) {
    const queryIdx = nextPath.indexOf("?");
    if (queryIdx !== -1) {
      const sp = new URLSearchParams(nextPath.slice(queryIdx + 1));
      const from = sp.get("from")?.trim().toUpperCase();
      const to = sp.get("to")?.trim().toUpperCase();
      if (from && to) {
        return `Continue to your delivery request (${from} → ${to})`;
      }
    }
    return "Continue to your delivery request";
  }
  if (nextPath.startsWith("/traveler/apply")) {
    return "Continue to add your trip";
  }
  if (nextPath.startsWith("/customer")) {
    return "Continue to My requests";
  }
  if (nextPath.startsWith("/traveler")) {
    return "Continue to My trips";
  }
  if (nextPath.startsWith("/admin")) {
    return "Continue to Admin workspace";
  }
  if (nextPath.startsWith("/profile")) {
    return "Continue to Contact profile";
  }
  return null;
}

export function AuthStepIndicator({
  steps,
  activeStepId,
}: {
  steps: readonly AuthStep[];
  activeStepId: string;
}) {
  const activeIdx = Math.max(
    0,
    steps.findIndex((s) => s.id === activeStepId)
  );

  return (
    <nav aria-label="Account setup progress" className="mb-6">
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
  children,
}: {
  headerRight?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="border-b border-border bg-canvas">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-5 py-3.5 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <BrandLogo size="md" priority />
          </Link>
          {headerRight ?? (
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Back to homepage
            </Link>
          )}
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-6 sm:py-12">
        {children}
      </main>
    </div>
  );
}
