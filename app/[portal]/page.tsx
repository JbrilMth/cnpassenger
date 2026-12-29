import { Suspense } from "react";
import { AdminOverviewClient } from "@/components/AdminOverviewClient";
import { AdminShell } from "@/components/AdminShell";
import { db } from "@/db";
import type { Shipment } from "@/db/schema";
import { requireAdminPage } from "@/lib/auth/session";
import {
  getAdminOverviewQueueData,
  type WorkQueueItem,
} from "@/lib/domain/admin-queue";

async function AdminOverviewContent({
  params,
}: {
  params: Promise<{ portal: string }>;
}) {
  const { portal } = await params;
  const { profile, adminBasePath } = await requireAdminPage(portal);

  let items: WorkQueueItem[] = [];
  let manualShipments: Shipment[] = [];
  let loadError = false;

  try {
    const queueData = await getAdminOverviewQueueData(db, adminBasePath);
    items = queueData.items;
    manualShipments = queueData.manualShipments;
  } catch {
    loadError = true;
  }

  return (
    <AdminShell
      profile={{
        fullName: profile.fullName,
        username: profile.username,
        email: profile.email,
      }}
      adminBasePath={adminBasePath}
    >
      <AdminOverviewClient
        initialItems={items}
        manualShipments={manualShipments}
        loadError={loadError}
        adminBasePath={adminBasePath}
      />
    </AdminShell>
  );
}

export default function AdminOverviewPage({
  params,
}: {
  params: Promise<{ portal: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AdminOverviewContent params={params} />
    </Suspense>
  );
}
