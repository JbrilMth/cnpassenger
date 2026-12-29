import { connection } from "next/server";
import { Suspense } from "react";
import { AdminOverviewClient } from "@/components/AdminOverviewClient";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import type { Shipment } from "@/db/schema";
import { requireActiveProfile } from "@/lib/auth/session";
import {
  getAdminOverviewQueueData,
  type WorkQueueItem,
} from "@/lib/domain/admin-queue";

async function AdminOverviewContent() {
  await connection();
  const { profile } = await requireActiveProfile({
    roles: ["admin"],
    nextPath: "/admin",
  });

  let items: WorkQueueItem[] = [];
  let manualShipments: Shipment[] = [];
  let loadError = false;

  try {
    const queueData = await getAdminOverviewQueueData(db);
    items = queueData.items;
    manualShipments = queueData.manualShipments;
  } catch {
    loadError = true;
  }

  return (
    <AdminShell profile={profile}>
      <AdminOverviewClient
        initialItems={items}
        manualShipments={manualShipments}
        loadError={loadError}
      />
    </AdminShell>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas-ops text-sm text-ink-muted">
          Loading overview…
        </div>
      }
    >
      <AdminOverviewContent />
    </Suspense>
  );
}
