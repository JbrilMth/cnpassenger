"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import {
  computeArrivalOnDepartureChange,
  getArrivalCountryOptions,
  HOME_COUNTRY,
  isValidRoutePair,
  type RouteCountryOption,
} from "@/components/RouteCountryFields";
import { SignOutButton } from "@/components/SignOutButton";
import {
  AlertBanner,
  buttonClass,
  fieldClass,
  textLinkClass,
} from "@/components/ui/primitives";

export type RouteCheckerViewerRole =
  | "guest"
  | "onboarding"
  | "customer"
  | "traveler"
  | "admin";

export interface PublicRouteCheckerProps {
  initialHome?: RouteCountryOption;
  initialPartners: RouteCountryOption[];
  initialLoadError?: boolean;
  viewerRole?: RouteCheckerViewerRole;
  viewerUsername?: string | null;
}

export function PublicRouteChecker({
  initialHome = HOME_COUNTRY,
  initialPartners,
  initialLoadError = false,
  viewerRole = "guest",
  viewerUsername = null,
}: PublicRouteCheckerProps) {
  const router = useRouter();
  const fromId = useId();
  const toId = useId();

  const [home, setHome] = useState<RouteCountryOption>(initialHome);
  const [partners, setPartners] =
    useState<RouteCountryOption[]>(initialPartners);
  const [loadError, setLoadError] = useState<boolean>(initialLoadError);
  const [retrying, setRetrying] = useState(false);

  const [fromCode, setFromCode] = useState("");
  const [toCode, setToCode] = useState("");

  const paused = !loadError && partners.length === 0;
  const fromOptions = paused || loadError ? [] : [home, ...partners];
  const toOptions = getArrivalCountryOptions(fromCode, home, partners);
  const toLockedToHome = Boolean(fromCode) && fromCode !== home.code;
  const routeValid = isValidRoutePair(fromCode, toCode, home, partners);

  function handleFromChange(nextFrom: string) {
    setFromCode(nextFrom);
    setToCode((prevTo) =>
      computeArrivalOnDepartureChange(nextFrom, prevTo, partners)
    );
  }

  async function handleRetry() {
    setRetrying(true);
    try {
      const res = await fetch("/api/routes/countries", { cache: "no-store" });
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const data = (await res.json()) as {
        home: RouteCountryOption;
        partners: RouteCountryOption[];
      };
      setHome(data.home ?? HOME_COUNTRY);
      setPartners(data.partners ?? []);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setRetrying(false);
    }
  }

  function buildTargetUrl(): string {
    const query = new URLSearchParams({ from: fromCode, to: toCode });
    if (viewerRole === "customer") {
      return `/customer/apply?${query.toString()}`;
    }
    return `/apply/customer?${query.toString()}`;
  }

  function handleContinue() {
    if (!routeValid) return;
    router.push(buildTargetUrl());
  }

  return (
    <div
      id="check-route"
      className="scroll-mt-8 rounded-xl border border-border bg-surface p-6 shadow-[0_8px_24px_-18px_rgba(20,45,59,0.18)] sm:p-7"
    >
      <h2 className="text-xl font-semibold tracking-tight text-ink">
        Where’s it going?
      </h2>

      {loadError ? (
        <div className="mt-4">
          <AlertBanner
            tone="error"
            action={
              <button
                type="button"
                onClick={handleRetry}
                disabled={retrying}
                className={buttonClass({ variant: "secondary", size: "md" })}
              >
                {retrying ? "Loading…" : "Try again"}
              </button>
            }
          >
            We couldn’t load the countries. Try again.
          </AlertBanner>
        </div>
      ) : paused ? (
        <p role="status" className="mt-4 text-base text-ink-muted">
          Delivery requests are currently paused.
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor={fromId}
                className="block text-sm font-medium text-ink"
              >
                From
              </label>
              <select
                id={fromId}
                value={fromCode}
                onChange={(e) => handleFromChange(e.target.value)}
                className={`mt-1.5 ${fieldClass()}`}
              >
                <option value="">Choose a country</option>
                {fromOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label
                htmlFor={toId}
                className="block text-sm font-medium text-ink"
              >
                To
              </label>
              <select
                id={toId}
                value={toCode}
                onChange={(e) => setToCode(e.target.value)}
                disabled={!fromCode || toLockedToHome}
                className={`mt-1.5 ${fieldClass()}`}
              >
                {toLockedToHome ? null : (
                  <option value="">Choose a country</option>
                )}
                {toOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div aria-live="polite" className="min-h-[24px]">
            {routeValid ? (
              <p className="text-sm font-medium text-success-text">
                You can request this route.
              </p>
            ) : null}
          </div>

          {viewerRole === "traveler" || viewerRole === "admin" ? (
            <div className="space-y-3 rounded-lg border border-border bg-canvas p-4">
              <p className="text-sm font-medium text-ink">
                {viewerRole === "traveler"
                  ? `You’re signed in with a traveler account${viewerUsername ? ` (@${viewerUsername})` : ""}. Delivery requests use a customer account.`
                  : `You’re signed in${viewerUsername ? ` as @${viewerUsername}` : ""}. Delivery requests use a customer account.`}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={viewerRole === "traveler" ? "/traveler" : "/profile"}
                  className={buttonClass({ variant: "navy", size: "md" })}
                >
                  {viewerRole === "traveler" ? "Go to My Trips" : "My account"}
                </Link>
                <SignOutButton
                  className={buttonClass({ variant: "secondary", size: "md" })}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleContinue}
                disabled={!routeValid}
                className={buttonClass({
                  variant: "primary",
                  size: "md",
                  fullWidth: true,
                })}
              >
                Continue with this route
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              {viewerRole === "guest" ? (
                <p className="text-sm text-ink-muted">
                  You’ll sign in to finish your request.
                </p>
              ) : viewerRole === "onboarding" ? (
                <p className="text-sm text-ink-muted">
                  Finish your contact details next to submit your request.
                </p>
              ) : (
                <p className="text-sm text-ink-muted">
                  Signed in{viewerUsername ? ` as @${viewerUsername}` : ""}.{" "}
                  <Link href="/customer" className={textLinkClass}>
                    View my requests
                  </Link>
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
