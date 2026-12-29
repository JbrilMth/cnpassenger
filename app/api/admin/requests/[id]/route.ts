import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, requests, shipments } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth/session";
import {
  deleteRequestSafe,
  DomainError,
  getDeleteImpact,
  listCompatibleTripsForRequest,
  updateRequestAdmin,
} from "@/lib/domain/shipments";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { adminRequestUpdateSchema } from "@/lib/validation/schemas";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return jsonError("Request not found.", 404);

  try {
    const [row] = await db
      .select({ request: requests, customer: profiles })
      .from(requests)
      .innerJoin(profiles, eq(requests.customerProfileId, profiles.id))
      .where(eq(requests.id, id))
      .limit(1);

    if (!row) return jsonError("Request not found.", 404);

    const linkedShipments = await db
      .select()
      .from(shipments)
      .where(eq(shipments.requestId, id))
      .orderBy(desc(shipments.assignedAt));

    const compatibleTrips = await listCompatibleTripsForRequest(db, row.request);
    const deleteImpact = await getDeleteImpact(db, "request", id);

    return jsonNoStore({
      request: row.request,
      customer: row.customer,
      shipments: linkedShipments,
      compatibleTrips,
      deleteImpact,
    });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/requests/[id]:GET", err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return jsonError("Request not found.", 404);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = adminRequestUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const updated = await updateRequestAdmin(db, id, parsed.data);
    return jsonNoStore({ request: updated });
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, {
        code: err.code,
        fieldErrors: err.fieldErrors,
      });
    }
    return handleUnexpectedApiError("api/admin/requests/[id]:PATCH", err);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return jsonError("Request not found.", 404);

  try {
    await deleteRequestSafe(db, id);
    return jsonNoStore({ deleted: true });
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, { code: err.code });
    }
    return handleUnexpectedApiError("api/admin/requests/[id]:DELETE", err);
  }
}
