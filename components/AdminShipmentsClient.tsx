"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminHref } from "@/components/AdminBasePathContext";
import { ScrollSaveLink } from "@/components/AdminFilterBar";
import {
  AdminRowMenu,
  type AdminRowMenuItem,
} from "@/components/AdminRowMenu";
import { ShipmentStageBadge } from "@/components/StatusBadge";
import { AlertBanner, buttonClass } from "@/components/ui/primitives";
import type { Shipment } from "@/db/schema";
import { formatDecimalDisplay, formatRmb } from "@/lib/domain/format";

export function AdminShipmentsClient({
  initialShipments,
  returnTo,
  adminBasePath,
}: {
  initialShipments: Shipment[];
  returnTo: string;
  adminBasePath?: string;
}) {
  const router = useRouter();
  const adminHref = useAdminHref(adminBasePath);
  const [list, setList] = useState(initialShipments);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runAction(
    id: string,
    action: "mark_picked_up" | "mark_delivered" | "cancel_before_pickup"
  ) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/shipments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          cancelReason:
            action === "cancel_before_pickup"
              ? "Canceled before pickup by admin"
              : undefined,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error || "Could not update shipment.");
        return;
      }
      setList((prev) =>
        prev.map((item) => (item.id === id ? body.shipment : item))
      );
      setConfirmCancelId(null);
      router.refresh();
    } catch {
      setError("Network error while updating shipment.");
    } finally {
      setBusyId(null);
    }
  }

  function buildRowMenuItems(s: Shipment): AdminRowMenuItem[] {
    const items: AdminRowMenuItem[] = [];
    if (s.stage === "assigned") {
      items.push({
        id: "pickup",
        label: "Mark picked up",
        disabled: busyId === s.id,
        onSelect: () => runAction(s.id, "mark_picked_up"),
      });
      items.push({
        id: "cancel",
        label: "Cancel before pickup",
        destructive: true,
        disabled: busyId === s.id,
        onSelect: () => setConfirmCancelId(s.id),
      });
    } else if (s.stage === "picked_up") {
      items.push({
        id: "deliver",
        label: "Mark delivered",
        disabled: busyId === s.id,
        onSelect: () => runAction(s.id, "mark_delivered"),
      });
    }
    return items;
  }

  if (list.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-ink-muted">
        No shipments match the current filters.
      </div>
    );
  }

  const cancelTarget = list.find((x) => x.id === confirmCancelId) ?? null;

  return (
    <div className="space-y-4">
      {error ? <AlertBanner tone="error">{error}</AlertBanner> : null}

      {cancelTarget ? (
        <AlertBanner
          tone="error"
          action={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyId === cancelTarget.id}
                onClick={() =>
                  runAction(cancelTarget.id, "cancel_before_pickup")
                }
                className={buttonClass({ variant: "danger", size: "sm" })}
              >
                {busyId === cancelTarget.id
                  ? "Canceling…"
                  : `Confirm cancel ${cancelTarget.referenceCode}`}
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancelId(null)}
                className={buttonClass({ variant: "secondary", size: "sm" })}
              >
                Keep shipment
              </button>
            </div>
          }
        >
          Confirm canceling{" "}
          <strong className="font-mono">{cancelTarget.referenceCode}</strong>{" "}
          before pickup? Trip capacity on{" "}
          <strong className="font-mono">{cancelTarget.tripRefSnapshot}</strong>{" "}
          will be restored.
        </AlertBanner>
      ) : null}

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-lg border border-border bg-surface md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wider text-ink-muted">
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Route &amp; parties</th>
              <th className="px-4 py-3 text-right">Weight &amp; price</th>
              <th className="px-4 py-3">Linked records</th>
              <th className="px-4 py-3">Stage</th>
              <th className="px-4 py-3 text-right">Next action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.map((s) => {
              const detailHref = `${adminHref(`/shipments/${s.id}`)}?returnTo=${encodeURIComponent(returnTo)}`;
              const menuItems = buildRowMenuItems(s);
              return (
                <tr
                  key={s.id}
                  className="transition-colors duration-150 hover:bg-surface-subtle"
                >
                  <td className="px-4 py-3.5">
                    <ScrollSaveLink
                      href={detailHref}
                      storageKey="admin-shipments"
                      className="tabular-nums font-mono font-semibold text-accent underline"
                    >
                      {s.referenceCode}
                    </ScrollSaveLink>
                    {s.needsManualResolution ? (
                      <div className="mt-0.5 text-[11px] font-semibold text-danger-text">
                        Manual resolution
                      </div>
                    ) : null}
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="font-medium text-ink">{s.routeSnapshot}</div>
                    <div className="text-xs text-ink-muted">
                      {s.customerNameSnapshot} → {s.travelerNameSnapshot}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-right tabular-nums">
                    <div className="font-semibold text-ink">
                      {formatDecimalDisplay(s.agreedWeightKg)} kg ·{" "}
                      {formatRmb(s.baseDeliveryPriceRmb)}
                    </div>
                    <div className="text-xs text-ink-muted">
                      {formatRmb(s.agreedPricePerKgRmb)}/kg
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-xs tabular-nums">
                    <div className="flex flex-col gap-0.5">
                      {s.requestId ? (
                        <Link
                          href={adminHref(`/requests/${s.requestId}`)}
                          prefetch={false}
                          className="font-mono font-semibold text-ink underline hover:text-accent"
                        >
                          {s.requestRefSnapshot}
                        </Link>
                      ) : (
                        <span className="font-mono text-ink-muted">
                          {s.requestRefSnapshot}
                        </span>
                      )}
                      {s.tripId ? (
                        <Link
                          href={adminHref(`/trips/${s.tripId}`)}
                          prefetch={false}
                          className="font-mono text-ink-muted underline hover:text-accent"
                        >
                          {s.tripRefSnapshot}
                        </Link>
                      ) : (
                        <span className="font-mono text-ink-muted">
                          {s.tripRefSnapshot}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <ShipmentStageBadge stage={s.stage} />
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <ScrollSaveLink
                        href={detailHref}
                        storageKey="admin-shipments"
                        className="inline-flex min-h-[36px] items-center rounded-md border border-navy bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors duration-150 hover:bg-navy hover:text-white"
                      >
                        Open shipment
                      </ScrollSaveLink>
                      <AdminRowMenu
                        items={menuItems}
                        label={`Actions for ${s.referenceCode}`}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile compact cards */}
      <div className="space-y-3 md:hidden">
        {list.map((s) => {
          const detailHref = `${adminHref(`/shipments/${s.id}`)}?returnTo=${encodeURIComponent(returnTo)}`;
          return (
            <div
              key={s.id}
              className="space-y-2 rounded-lg border border-border bg-surface p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <ScrollSaveLink
                  href={detailHref}
                  storageKey="admin-shipments"
                  className="tabular-nums font-mono text-sm font-semibold text-accent underline"
                >
                  {s.referenceCode}
                </ScrollSaveLink>
                <ShipmentStageBadge stage={s.stage} />
              </div>
              <p className="text-sm font-medium text-ink">{s.routeSnapshot}</p>
              <p className="tabular-nums text-xs text-ink-muted">
                {formatDecimalDisplay(s.agreedWeightKg)} kg ·{" "}
                {formatRmb(s.baseDeliveryPriceRmb)} · {s.requestRefSnapshot} →{" "}
                {s.tripRefSnapshot}
              </p>
              <div className="flex items-center justify-between gap-2 pt-1">
                <ScrollSaveLink
                  href={detailHref}
                  storageKey="admin-shipments"
                  className="inline-flex min-h-[36px] items-center rounded-md border border-navy bg-surface px-3 py-1.5 text-xs font-semibold text-ink"
                >
                  Open shipment
                </ScrollSaveLink>
                <AdminRowMenu
                  items={buildRowMenuItems(s)}
                  label={`Actions for ${s.referenceCode}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
