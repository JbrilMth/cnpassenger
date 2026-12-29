"use client";

import {
  ChevronDown,
  ExternalLink,
  Mail,
  MessageSquare,
  Phone,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { buildWhatsAppLink } from "@/lib/domain/format";

export interface ContactPersonInfo {
  fullName?: string | null;
  username?: string | null;
  email?: string | null;
  phoneE164: string;
  whatsappE164: string;
  wechatId: string;
  phoneSameAsWhatsapp?: boolean;
}

export function AdminContactMenu({
  person,
  buttonLabel = "Contact",
  roleLabel,
  prefillMessage,
  align = "left",
  footerSlot,
  compact = false,
}: {
  person: ContactPersonInfo;
  buttonLabel?: string;
  roleLabel?: string;
  prefillMessage?: string;
  align?: "left" | "right";
  footerSlot?: React.ReactNode;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const waHref = buildWhatsAppLink(person.whatsappE164, prefillMessage);

  useEffect(() => {
    if (!open) return;

    function handleOutside(event: MouseEvent) {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border-strong bg-surface font-medium text-ink transition-colors duration-150 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
          compact
            ? "min-h-[36px] px-2.5 py-1.5 text-xs"
            : "min-h-[40px] px-3 py-1.5 text-xs sm:text-sm"
        }`}
      >
        <MessageSquare
          className="h-3.5 w-3.5 text-ink-muted"
          aria-hidden="true"
        />
        <span>{buttonLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-ink-muted transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label={buttonLabel}
          className={`absolute z-40 mt-1.5 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border-strong bg-surface p-3.5 text-left shadow-lg ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="flex items-start justify-between gap-2 border-b border-border pb-2.5">
            <div className="min-w-0">
              {roleLabel ? (
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  {roleLabel}
                </p>
              ) : null}
              <p className="truncate text-sm font-semibold text-ink">
                {person.fullName || "Guest contact"}
                {person.username ? (
                  <span className="ml-1.5 text-xs font-normal text-ink-muted">
                    @{person.username}
                  </span>
                ) : null}
              </p>
              {person.email ? (
                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-muted">
                  <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{person.email}</span>
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close contact options"
              className="cursor-pointer rounded p-1 text-ink-muted hover:bg-surface-subtle hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 space-y-2.5 text-xs">
            {/* Phone */}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-ink-muted">
                  Phone{person.phoneSameAsWhatsapp ? " (same as WhatsApp)" : ""}
                </p>
                <p className="tabular-nums truncate font-mono font-semibold text-ink">
                  {person.phoneE164}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <a
                  href={`tel:${person.phoneE164}`}
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-border-strong bg-surface px-2 py-1 text-xs font-medium text-ink hover:bg-surface-subtle"
                >
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  <span>Call</span>
                </a>
                <CopyButton value={person.phoneE164} label="phone" />
              </div>
            </div>

            {/* WhatsApp */}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-ink-muted">
                  WhatsApp
                </p>
                <p className="tabular-nums truncate font-mono font-semibold text-ink">
                  {person.whatsappE164}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {waHref ? (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-navy bg-navy px-2 py-1 text-xs font-medium text-white hover:bg-navy-hover"
                  >
                    <span>Chat</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : null}
                <CopyButton value={person.whatsappE164} label="WA" />
              </div>
            </div>

            {/* WeChat */}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-ink-muted">
                  WeChat ID
                </p>
                <p className="truncate font-mono font-semibold text-ink">
                  {person.wechatId}
                </p>
              </div>
              <div className="shrink-0">
                <CopyButton value={person.wechatId} label="WeChat" />
              </div>
            </div>
          </div>

          {footerSlot ? (
            <div className="mt-3 border-t border-border pt-3">{footerSlot}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
