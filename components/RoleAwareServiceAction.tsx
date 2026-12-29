import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SignOutButton } from "@/components/SignOutButton";
import { buttonClass, textLinkClass } from "@/components/ui/primitives";
import { getAuthContext, getHomePathForRole } from "@/lib/auth/session";
import {
  DEFAULT_LOCALE,
  localizePublicPath,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

export interface RoleAwareServiceActionProps {
  targetRole: "customer" | "traveler";
  ctaLabel: string;
  guestHelper: string;
  locale?: Locale;
}

const PRIMARY_BTN_CLASS = buttonClass({ variant: "primary", size: "md" });

export async function RoleAwareServiceAction({
  targetRole,
  ctaLabel,
  guestHelper,
  locale = DEFAULT_LOCALE,
}: RoleAwareServiceActionProps) {
  const ctx = await getAuthContext();
  const t = getMessages(locale).forTravelers;

  const applyEntryHref = localizePublicPath(
    targetRole === "customer" ? "/apply/customer" : "/apply/traveler",
    locale
  );
  const formHref =
    targetRole === "customer" ? "/customer/apply" : "/traveler/apply";
  const matchingDashboardLabel =
    targetRole === "customer" ? t.viewMyRequests : t.viewMyTrips;
  const matchingDashboardHref =
    targetRole === "customer" ? "/customer" : "/traveler";

  if (!ctx || !ctx.profile || ctx.profile.status !== "active") {
    const helperText =
      !ctx || ctx.profile?.status === "deactivated"
        ? guestHelper
        : t.onboardingHelper;

    return (
      <div className="space-y-2.5">
        <div>
          <Link href={applyEntryHref} className={PRIMARY_BTN_CLASS}>
            {ctaLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <p className="text-sm text-ink-muted">{helperText}</p>
      </div>
    );
  }

  if (ctx.profile.role === targetRole) {
    return (
      <div className="space-y-2.5">
        <div>
          <Link href={formHref} className={PRIMARY_BTN_CLASS}>
            {ctaLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <p className="text-sm text-ink-muted">
          {t.signedInAs} @{ctx.profile.username}.{" "}
          <Link href={matchingDashboardHref} className={textLinkClass}>
            {matchingDashboardLabel}
          </Link>
        </p>
      </div>
    );
  }

  const currentWorkspaceHref = getHomePathForRole(ctx.profile.role);
  const currentWorkspaceLabel =
    ctx.profile.role === "admin"
      ? t.wrongRole.myAccount
      : ctx.profile.role === "traveler"
        ? t.wrongRole.goToMyTrips
        : t.wrongRole.goToMyRequests;
  const currentRoleLabel =
    ctx.profile.role === "traveler"
      ? t.wrongRole.roleTraveler
      : t.wrongRole.roleCustomer;

  return (
    <div className="max-w-xl rounded-lg border border-border bg-surface p-4 sm:p-5">
      <p className="text-sm font-semibold text-ink">
        {ctx.profile.role === "admin"
          ? `${t.wrongRole.signedInAsAdminPrefix} @${ctx.profile.username}`
          : `${t.wrongRole.signedInWithRolePrefix} ${currentRoleLabel} (@${ctx.profile.username})`}
      </p>
      <p className="mt-1 text-sm leading-6 text-ink-muted">
        {targetRole === "customer"
          ? `${t.wrongRole.deliveryUsesCustomer} ${t.wrongRole.switchAccountSuffixCustomer}`
          : `${t.wrongRole.tripsUseTraveler} ${t.wrongRole.switchAccountSuffixTraveler}`}
      </p>
      <div className="mt-3.5 flex flex-wrap items-center gap-3">
        <Link href={currentWorkspaceHref} className={PRIMARY_BTN_CLASS}>
          {currentWorkspaceLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <SignOutButton
          locale={locale}
          className={buttonClass({ variant: "secondary", size: "md" })}
        />
      </div>
    </div>
  );
}

export function RoleAwareServiceActionFallback({
  targetRole,
  ctaLabel,
  guestHelper,
  locale = DEFAULT_LOCALE,
}: RoleAwareServiceActionProps) {
  const applyEntryHref = localizePublicPath(
    targetRole === "customer" ? "/apply/customer" : "/apply/traveler",
    locale
  );

  return (
    <div className="space-y-2.5">
      <div>
        <Link href={applyEntryHref} className={PRIMARY_BTN_CLASS}>
          {ctaLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <p className="text-sm text-ink-muted">{guestHelper}</p>
    </div>
  );
}
