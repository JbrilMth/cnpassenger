import type { ReactNode } from "react";

export type ButtonVariant =
  | "primary"
  | "navy"
  | "secondary"
  | "ghost"
  | "danger"
  | "danger-outline";

export type ButtonSize = "sm" | "md";

const BUTTON_VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-white hover:bg-accent-hover disabled:bg-[#CBBFB7] disabled:text-white/90",
  navy: "bg-navy text-white hover:bg-navy-hover disabled:opacity-60",
  secondary:
    "border border-border-strong bg-surface text-ink hover:bg-surface-subtle disabled:opacity-60",
  ghost: "text-ink-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-60",
  danger:
    "bg-danger-text text-white hover:bg-[#7F1616] disabled:opacity-60",
  "danger-outline":
    "border border-danger-border bg-surface text-danger-text hover:bg-danger-bg disabled:opacity-60",
};

const BUTTON_SIZE_STYLES: Record<ButtonSize, string> = {
  sm: "min-h-[36px] px-3 py-1.5 text-xs",
  md: "min-h-[44px] px-5 py-2.5 text-sm",
};

export function buttonClass({
  variant = "primary",
  size = "md",
  fullWidth = false,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
} = {}): string {
  return [
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-md font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed",
    BUTTON_VARIANT_STYLES[variant],
    BUTTON_SIZE_STYLES[size],
    fullWidth ? "w-full" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function fieldClass({
  hasError = false,
  compact = false,
  tabular = false,
}: {
  hasError?: boolean;
  compact?: boolean;
  tabular?: boolean;
} = {}): string {
  return [
    "block w-full min-w-0 rounded-md border bg-surface text-sm text-ink placeholder:text-[#7D8C95] transition-colors duration-150 focus:border-focus focus:outline-none focus:ring-1 focus:ring-focus disabled:bg-neutral-bg disabled:text-ink-subtle",
    hasError ? "border-danger-text" : "border-border-strong",
    compact ? "min-h-[38px] px-3 py-1.5" : "min-h-[44px] px-3 py-2",
    tabular ? "tabular-nums" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export const textLinkClass =
  "font-semibold text-ink underline decoration-accent/75 decoration-2 underline-offset-4 transition-colors duration-150 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export type AlertTone = "info" | "success" | "warning" | "error";

const ALERT_STYLES: Record<AlertTone, string> = {
  info: "border-info-border bg-info-bg text-info-text",
  success: "border-success-border bg-success-bg text-success-text",
  warning: "border-warning-border/50 bg-warning-bg text-warning-text",
  error: "border-danger-border bg-danger-bg text-danger-text",
};

export function AlertBanner({
  tone = "info",
  title,
  children,
  action,
  className = "",
}: {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const role = tone === "error" || tone === "warning" ? "alert" : "status";
  return (
    <div
      role={role}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${ALERT_STYLES[tone]} ${className}`.trim()}
    >
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={title ? "mt-0.5" : ""}>{children}</div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function FieldError({
  id,
  message,
}: {
  id?: string;
  message?: string | null;
}) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-danger-text">
      {message}
    </p>
  );
}

export function EmptyState({
  title,
  description,
  action,
  compact = false,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-border bg-surface text-center ${
        compact ? "px-6 py-8" : "px-6 py-12"
      }`}
    >
      <p className="text-base font-semibold text-ink">{title}</p>
      {description ? (
        <p className="mx-auto mt-2 max-w-[48ch] text-sm leading-6 text-ink-muted">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5 flex justify-center gap-3">{action}</div> : null}
    </div>
  );
}
