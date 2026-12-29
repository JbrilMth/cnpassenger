"use client";

import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Phone,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAdminHref } from "@/components/AdminBasePathContext";
import { CopyButton } from "@/components/CopyButton";
import { ExchangeStatusBadge } from "@/components/StatusBadge";
import type {
  CurrencyExchangeRequest,
  CurrencyExchangeStatus,
} from "@/db/schema";
import {
  BASE_CURRENCY_CODE,
  BASE_CURRENCY_SHORT,
  EXCHANGE_STATUSES,
} from "@/lib/constants/currencies";
import {
  buildWhatsAppLink,
  formatExchangeSideSummary,
  formatWaitingTime,
} from "@/lib/domain/format";

function shortLabel(code: string): string {
  return code === BASE_CURRENCY_CODE ? BASE_CURRENCY_SHORT : code;
}

function formatFullTimestamp(value: Date | string | null): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminCurrencyExchangeDetailClient({
  initialRequest,
  returnTo,
  adminBasePath,
}: {
  initialRequest: CurrencyExchangeRequest;
  returnTo?: string;
  adminBasePath?: string;
}) {
  const adminHref = useAdminHref(adminBasePath);
  const resolvedReturnTo = returnTo ?? adminHref("/currency-exchange");
  const [req, setReq] = useState<CurrencyExchangeRequest>(initialRequest);
  const [status, setStatus] = useState<CurrencyExchangeStatus>(
    initialRequest.status
  );
  const [adminNotes, setAdminNotes] = useState(initialRequest.adminNotes);
  const [saving, setSaving] = useState(false);
  const [markingContacted, setMarkingContacted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const sourceShort = req.sourceShortLabel || shortLabel(req.sourceCurrencyCode);
  const targetShort = req.targetShortLabel || shortLabel(req.targetCurrencyCode);
  const summary = formatExchangeSideSummary({
    amountOffered: req.amountOffered,
    amountSide: req.amountSide,
    sourceShortLabel: sourceShort,
    targetShortLabel: targetShort,
    amountShortLabel: req.amountShortLabel,
  });

  const whatsappUrl = buildWhatsAppLink(
    req.whatsappE164,
    `Hello! Regarding your CNPassengers currency exchange request ${req.referenceCode} (${summary.headline}), here is our rate and details:`
  );

  async function handleMarkContacted() {
    setMarkingContacted(true);
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      const res = await fetch(`/api/admin/currency-exchange/${req.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_contacted", adminNotes }),
      });
      const json = (await res.json()) as {
        request?: CurrencyExchangeRequest;
        error?: string;
      };
      if (!res.ok || !json.request) {
        setErrorMsg(json.error ?? "Failed to mark request as Contacted.");
        return;
      }
      setReq(json.request);
      setStatus(json.request.status);
      setAdminNotes(json.request.adminNotes);
      setSavedMsg("Marked as Contacted and recorded first contact time.");
    } catch {
      setErrorMsg("Network error updating request.");
    } finally {
      setMarkingContacted(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      const res = await fetch(`/api/admin/currency-exchange/${req.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNotes }),
      });
      const json = (await res.json()) as {
        request?: CurrencyExchangeRequest;
        error?: string;
      };
      if (!res.ok || !json.request) {
        setErrorMsg(json.error ?? "Could not save changes.");
        return;
      }
      setReq(json.request);
      setStatus(json.request.status);
      setAdminNotes(json.request.adminNotes);
      setSavedMsg("Exchange request updated.");
    } catch {
      setErrorMsg("Network error saving changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <nav aria-label="Breadcrumb" className="text-xs text-[#4B616E]">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link
                href={adminHref()}
                prefetch={false}
                className="hover:text-[#142D3B] hover:underline"
              >
                Overview
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={resolvedReturnTo}
                prefetch={false}
                className="hover:text-[#142D3B] hover:underline"
              >
                Currency exchange
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-mono font-semibold text-[#142D3B]">
              {req.referenceCode}
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="tabular-nums font-mono text-2xl font-semibold text-[#142D3B]">
                {req.referenceCode}
              </h1>
              <ExchangeStatusBadge status={req.status} />
              {req.status === "New" ? (
                <span className="text-xs font-semibold text-[#92400E]">
                  {formatWaitingTime(req.createdAt)}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-[#4B616E]">
              {summary.headline} ({summary.directionLabel})
            </p>
          </div>

          {req.status === "New" ? (
            <button
              type="button"
              disabled={markingContacted}
              onClick={handleMarkContacted}
              className="inline-flex items-center gap-2 rounded-md bg-[#AC402A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#913421] disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {markingContacted ? "Marking…" : "Mark Contacted"}
            </button>
          ) : null}
        </div>
      </div>

      {/* Exchange summary card */}
      <section className="rounded-lg border border-border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[#4B616E]">
            Exchange request details
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded border px-2 py-0.5 text-xs font-semibold ${
                summary.side === "want"
                  ? "border-accent/40 bg-accent-tint text-accent"
                  : "border-info-border bg-info-bg text-info-text"
              }`}
            >
              {summary.side === "want" ? "Wants to receive" : "Has"}
            </span>
            <span className="tabular-nums rounded-md border border-ink/15 bg-canvas px-2.5 py-1 text-xs font-semibold text-ink">
              {summary.headline}
            </span>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div
            className={`rounded-md border p-4 ${
              summary.side === "have"
                ? "border-[#AC402A]/40 bg-[#FDF7F5]"
                : "border-[#E2DDD2] bg-[#FAF8F4]"
            }`}
          >
            <p className="text-xs font-medium text-ink-muted">Has (gives)</p>
            <p className="mt-1 tabular-nums text-xl font-semibold text-[#142D3B]">
              {summary.side === "have" ? summary.formattedAmount : sourceShort}
            </p>
            <p className="mt-0.5 text-xs text-[#4B616E]">
              {req.sourceCurrencyLabel} ({req.sourceCurrencyCode})
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-[#546A76]">
              {summary.side === "have"
                ? "Specified by visitor"
                : "Quoted privately by admin"}
            </p>
          </div>

          <div
            className={`rounded-md border p-4 ${
              summary.side === "want"
                ? "border-[#AC402A]/40 bg-[#FDF7F5]"
                : "border-[#E2DDD2] bg-[#FAF8F4]"
            }`}
          >
            <p className="text-xs font-medium text-ink-muted">Wants to receive</p>
            <p className="mt-1 flex items-center gap-1.5 tabular-nums text-xl font-semibold text-[#142D3B]">
              <ArrowRight
                className="h-4 w-4 text-[#AC402A]"
                aria-hidden="true"
              />
              {summary.side === "want" ? summary.formattedAmount : targetShort}
            </p>
            <p className="mt-0.5 text-xs text-[#4B616E]">
              {req.targetCurrencyLabel} ({req.targetCurrencyCode})
            </p>
            <p className="mt-1.5 text-[11px] font-medium text-[#546A76]">
              {summary.side === "want"
                ? "Specified by visitor"
                : "Quoted privately by admin"}
            </p>
          </div>

          <div className="rounded-md border border-[#E2DDD2] bg-[#FAF8F4] p-4">
            <p className="text-xs text-[#4B616E]">Timeline</p>
            <p className="mt-1 text-xs text-[#142D3B]">
              <span className="font-semibold">Received:</span>{" "}
              <span className="tabular-nums">
                {formatFullTimestamp(req.createdAt)}
              </span>
            </p>
            <p className="mt-1 text-xs text-[#142D3B]">
              <span className="font-semibold">First contacted:</span>{" "}
              <span className="tabular-nums">
                {formatFullTimestamp(req.firstContactedAt)}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Contact panel */}
      <section className="rounded-lg border border-border bg-white p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[#4B616E]">
          Private contact details
        </h2>
        <p className="mt-1 text-xs text-[#4B616E]">
          Use any channel below to quote your private rate and agree on handover
          steps.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {/* WeChat */}
          <div className="rounded-md border border-[#E2DDD2] bg-[#FAF8F4] p-4">
            <p className="text-xs font-semibold text-[#4B616E]">WeChat ID</p>
            <p className="mt-1 break-all font-mono text-sm font-semibold text-[#142D3B]">
              {req.wechatId}
            </p>
            <div className="mt-3">
              <CopyButton value={req.wechatId} label="WeChat" />
            </div>
          </div>

          {/* WhatsApp */}
          <div className="rounded-md border border-[#E2DDD2] bg-[#FAF8F4] p-4">
            <p className="text-xs font-semibold text-[#4B616E]">WhatsApp</p>
            <p className="mt-1 tabular-nums font-mono text-sm font-semibold text-[#142D3B]">
              {req.whatsappE164}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md bg-[#142D3B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1D3E52]"
                >
                  Open WhatsApp
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              ) : null}
              <CopyButton value={req.whatsappE164} label="WhatsApp" />
            </div>
          </div>

          {/* Phone */}
          <div className="rounded-md border border-[#E2DDD2] bg-[#FAF8F4] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#4B616E]">
                Phone number
              </p>
              {req.phoneSameAsWhatsapp ? (
                <span className="rounded bg-[#EDF2F6] px-1.5 py-0.5 text-[11px] font-medium text-[#142D3B]">
                  Same as WhatsApp
                </span>
              ) : null}
            </div>
            <p className="mt-1 tabular-nums font-mono text-sm font-semibold text-[#142D3B]">
              {req.phoneE164}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={`tel:${req.phoneE164}`}
                className="inline-flex items-center gap-1 rounded-md border border-[#D4CEC2] bg-white px-2.5 py-1 text-xs font-medium text-[#142D3B] hover:bg-[#F3F0EA]"
              >
                <Phone className="h-3 w-3" aria-hidden="true" />
                Call
              </a>
              <CopyButton value={req.phoneE164} label="Phone" />
            </div>
          </div>
        </div>
      </section>

      {/* Status & admin notes form */}
      <section className="rounded-lg border border-border bg-white p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[#4B616E]">
          Status &amp; private notes
        </h2>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          {errorMsg ? (
            <div
              role="alert"
              className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#991B1B]"
            >
              {errorMsg}
            </div>
          ) : null}
          {savedMsg ? (
            <div
              role="status"
              className="rounded-md border border-[#6EE7B7] bg-[#ECFDF5] px-3.5 py-2 text-xs font-medium text-[#065F46]"
            >
              {savedMsg}
            </div>
          ) : null}

          <div className="max-w-xs space-y-1.5">
            <label
              htmlFor="exchange-status"
              className="block text-sm font-semibold text-[#142D3B]"
            >
              Status
            </label>
            <select
              id="exchange-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as CurrencyExchangeStatus)
              }
              className="w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B]"
            >
              {EXCHANGE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="exchange-admin-notes"
              className="block text-sm font-semibold text-[#142D3B]"
            >
              Private admin notes
            </label>
            <textarea
              id="exchange-admin-notes"
              rows={4}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Record the quoted rate, handover method, meeting time, or follow-up notes (visible only to admins)."
              className="w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm text-[#142D3B] placeholder:text-[#7A8C96]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-[#142D3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D3E52] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save updates"}
          </button>
        </form>
      </section>
    </div>
  );
}
