import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { shipments } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth/session";
import { assignRequestToTrip, DomainError } from "@/lib/domain/shipments";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import {
  assignShipmentSchema,
  shipmentStageSchema,
} from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const stage = searchParams.get("stage")?.trim() || "";
  const manualOnly = searchParams.get("manual") === "1";

  const conditions = [];
  if (stage && shipmentStageSchema.safeParse(stage).success) {
    conditions.push(
      eq(shipments.stage, stage as typeof shipments.$inferSelect.stage)
    );
  }
  if (manualOnly) {
    conditions.push(eq(shipments.needsManualResolution, true));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(shipments.referenceCode, pattern),
        ilike(shipments.requestRefSnapshot, pattern),
        ilike(shipments.tripRefSnapshot, pattern),
        ilike(shipments.customerNameSnapshot, pattern),
        ilike(shipments.travelerNameSnapshot, pattern),
        ilike(shipments.routeSnapshot, pattern)
      )
    );
  }

  try {
    const rows = await db
      .select()
      .from(shipments)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(shipments.assignedAt));

    return jsonNoStore({ shipments: rows });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/shipments:GET", err);
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = assignShipmentSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const result = await assignRequestToTrip(db, parsed.data);
    return jsonNoStore(result, { status: 201 });
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, { code: err.code });
    }
    if (
      err instanceof Error &&
      err.message.includes("shipments_one_active_per_request_uidx")
    ) {
      return jsonError(
        "This request already has an active shipment assignment.",
        409,
        { code: "REQUEST_ALREADY_ASSIGNED" }
      );
    }
    return handleUnexpectedApiError("api/admin/shipments:POST", err);
  }
}
