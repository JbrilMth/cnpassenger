"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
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
import {
  DEFAULT_LOCALE,
  localizeCountryName,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import {
  clearFormDraft,
  hydrateFormDraftOnMount,
  setFormDraft,
} from "@/lib/i18n/form-draft-store";
import { getMessages } from "@/lib/i18n/messages";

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
  locale?: Locale;
}

interface RouteCheckerDraft {
  fromCode: string;
  toCode: string;
}

export function PublicRouteChecker({
  initialHome = HOME_COUNTRY,
  initialPartners,
  initialLoadError = false,
  viewerRole = "guest",
  viewerUsername = null,
  locale = DEFAULT_LOCALE,
}: PublicRouteCheckerProps) {
  const router = useRouter();
  const fromId = useId();
  const toId = useId();
  const t = getMessages(locale).sendAnItem;

  const [home, setHome] = useState<RouteCountryOption>(initialHome);
  const [partners, setPartners] =
    useState<RouteCountryOption[]>(initialPartners);
  const [loadError, setLoadError] = useState<boolean>(initialLoadError);
  const [retrying, setRetrying] = useState(false);

  const [fromCode, setFromCode] = useState("");
  const [toCode, setToCode] = useState("");

  const localizedHome = useMemo<RouteCountryOption>(
    () => ({
      code: home.code,
      name: localizeCountryName(home.code, home.name, locale),
    }),
    [home, locale]
  );

  const localizedPartners = useMemo<RouteCountryOption[]>(
    () =>
      partners
        .map((p) => ({
          code: p.code,
          name: localizeCountryName(p.code, p.name, locale),
        }))
        .sort((a, b) =>
          a.name.localeCompare(b.name, locale === "fr" ? "fr" : "en")
        ),
    [partners, locale]
  );

  // Hydrate any in-flight country selection after an EN <-> FR switch
  useEffect(() => {
    return hydrateFormDraftOnMount<RouteCheckerDraft>(
      "route-checker",
      (draft) => {
        if (!draft.fromCode) return;
        const validFrom =
          draft.fromCode === home.code ||
          partners.some((p) => p.code === draft.fromCode);
        if (validFrom) {
          setFromCode(draft.fromCode);
          setToCode(
            computeArrivalOnDepartureChange(
              draft.fromCode,
              draft.toCode,
              partners
            )
          );
        }
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep latest selection in RAM only (flushed on language switch click)
  useEffect(() => {
    if (fromCode || toCode) {
      setFormDraft<RouteCheckerDraft>("route-checker", { fromCode, toCode });
    } else {
      clearFormDraft("route-checker");
    }
  }, [fromCode, toCode]);

  const paused = !loadError && localizedPartners.length === 0;
  const fromOptions =
    paused || loadError ? [] : [localizedHome, ...localizedPartners];
  const toOptions = getArrivalCountryOptions(
    fromCode,
    localizedHome,
    localizedPartners
  );
  const toLockedToHome = Boolean(fromCode) && fromCode !== localizedHome.code;
  const routeValid = isValidRoutePair(
    fromCode,
    toCode,
    localizedHome,
    localizedPartners
  );

  function handleFromChange(nextFrom: string) {
    setFromCode(nextFrom);
    setToCode((prevTo) =>
      computeArrivalOnDepartureChange(nextFrom, prevTo, localizedPartners)
    );
  }

  async function handleRetry() {
    setRetrying(true);
    try {
      const res = await fetch("/api/routes/countries", {
        cache: "no-store",
        headers: { "x-cnp-locale": locale },
      });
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
    return localizePublicPath(`/apply/customer?${query.toString()}`, locale);
  }

  function handleContinue() {
    if (!routeValid) return;
    clearFormDraft("route-checker");
    router.push(buildTargetUrl());
  }

  return (
    <div
      id="check-route"
      className="scroll-mt-8 rounded-xl border border-border bg-surface p-6 shadow-[0_8px_24px_-18px_rgba(20,45,59,0.18)] sm:p-7"
    >
      <h2 className="text-xl font-semibold tracking-tight text-ink">
        {t.selectorHeading}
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
                {retrying ? t.loadingRetry : t.retry}
              </button>
            }
          >
            {t.loadError}
          </AlertBanner>
        </div>
      ) : paused ? (
        <p role="status" className="mt-4 text-base text-ink-muted">
          {t.paused}
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor={fromId}
                className="block text-sm font-medium text-ink"
              >
                {t.fromLabel}
              </label>
              <select
                id={fromId}
                value={fromCode}
                onChange={(e) => handleFromChange(e.target.value)}
                className={`mt-1.5 ${fieldClass()}`}
              >
                <option value="">{t.chooseCountry}</option>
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
                {t.toLabel}
              </label>
              <select
                id={toId}
                value={toCode}
                onChange={(e) => setToCode(e.target.value)}
                disabled={!fromCode || toLockedToHome}
                className={`mt-1.5 ${fieldClass()}`}
              >
                {toLockedToHome ? null : (
                  <option value="">{t.chooseCountry}</option>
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
                {t.validRouteFeedback}
              </p>
            ) : null}
          </div>

          {viewerRole === "traveler" || viewerRole === "admin" ? (
            <div className="space-y-3 rounded-lg border border-border bg-canvas p-4">
              <p className="text-sm font-medium text-ink">
                {viewerRole === "traveler"
                  ? `${t.travelerSignedInPrefix}${viewerUsername ? ` (@${viewerUsername})` : ""}. ${t.deliveryUsesCustomerAccount}`
                  : `${t.adminSignedInPrefix}${viewerUsername ? ` ${t.signedInAs} @${viewerUsername}` : ""}. ${t.deliveryUsesCustomerAccount}`}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={viewerRole === "traveler" ? "/traveler" : "/profile"}
                  className={buttonClass({ variant: "navy", size: "md" })}
                >
                  {viewerRole === "traveler" ? t.goToMyTrips : t.myAccount}
                </Link>
                <SignOutButton
                  locale={locale}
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
                {t.continueButton}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              {viewerRole === "guest" ? (
                <p className="text-sm text-ink-muted">{t.guestHelper}</p>
              ) : viewerRole === "onboarding" ? (
                <p className="text-sm text-ink-muted">{t.onboardingHelper}</p>
              ) : (
                <p className="text-sm text-ink-muted">
                  {t.signedInPrefix}
                  {viewerUsername ? ` ${t.signedInAs} @${viewerUsername}` : ""}.{" "}
                  <Link href="/customer" className={textLinkClass}>
                    {t.viewMyRequests}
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
