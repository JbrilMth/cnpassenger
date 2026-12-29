import type {
  ApplicationStatus,
  CurrencyExchangeStatus,
  ShipmentStage,
} from "@/db/schema";

const APPLICATION_STYLES: Record<ApplicationStatus, string> = {
  Submitted: "bg-info-bg text-info-text border-info-border",
  "In Process": "bg-warning-bg text-warning-text border-warning-border/45",
  Ended: "bg-success-bg text-success-text border-success-border",
  Failed: "bg-danger-bg text-danger-text border-danger-border",
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2.5 py-0.5 text-xs font-medium tracking-tight ${APPLICATION_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

const SHIPMENT_LABELS: Record<ShipmentStage, string> = {
  assigned: "Assigned",
  picked_up: "Picked Up",
  delivered: "Delivered",
  canceled: "Canceled",
};

const SHIPMENT_STYLES: Record<ShipmentStage, string> = {
  assigned: "bg-info-bg text-info-text border-info-border",
  picked_up: "bg-warning-bg text-warning-text border-warning-border/45",
  delivered: "bg-success-bg text-success-text border-success-border",
  canceled: "bg-neutral-bg text-neutral-text border-neutral-border",
};

export function ShipmentStageBadge({ stage }: { stage: ShipmentStage }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2.5 py-0.5 text-xs font-medium tracking-tight ${SHIPMENT_STYLES[stage]}`}
    >
      {SHIPMENT_LABELS[stage]}
    </span>
  );
}

const EXCHANGE_STYLES: Record<CurrencyExchangeStatus, string> = {
  New: "bg-warning-bg text-warning-text border-warning-border/45",
  Contacted: "bg-info-bg text-info-text border-info-border",
  Completed: "bg-success-bg text-success-text border-success-border",
  Cancelled: "bg-neutral-bg text-neutral-text border-neutral-border",
};

export function ExchangeStatusBadge({
  status,
}: {
  status: CurrencyExchangeStatus;
}) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2.5 py-0.5 text-xs font-medium tracking-tight ${EXCHANGE_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

export function CompatibleBadge({ compatible }: { compatible: boolean }) {
  return compatible ? (
    <span className="inline-flex items-center whitespace-nowrap rounded-md border border-success-border bg-success-bg px-2.5 py-0.5 text-xs font-semibold tracking-tight text-success-text">
      Compatible
    </span>
  ) : (
    <span className="inline-flex items-center whitespace-nowrap rounded-md border border-neutral-border bg-neutral-bg px-2.5 py-0.5 text-xs font-medium tracking-tight text-neutral-text">
      Not compatible
    </span>
  );
}
