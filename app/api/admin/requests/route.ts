import { and, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { profiles, requests, shipments } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth/session";
import { createRequestRecord, DomainError } from "@/lib/domain/shipments";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import {
  applicationStatusSchema,
  requestCreateSchema,
} from "@/lib/validation/schemas";
import { z } from "zod";

const adminRequestCreateSchema = requestCreateSchema.extend({
  customerProfileId: z.string().uuid("Select a customer account."),
  adminNotes: z.string().max(4000).optional().default(""),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";
  const route = searchParams.get("route")?.trim() || "";

  const conditions = [];
  if (status && applicationStatusSchema.safeParse(status).success) {
    conditions.push(
      eq(requests.status, status as typeof requests.$inferSelect.status)
    );
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(requests.referenceCode, pattern),
        ilike(profiles.username, pattern),
        ilike(profiles.fullName, pattern),
        ilike(profiles.phoneE164, pattern),
        ilike(profiles.whatsappE164, pattern),
        ilike(profiles.wechatId, pattern)
      )
    );
  }
  if (route) {
    const pattern = `%${route}%`;
    conditions.push(
      or(
        ilike(requests.pickupCity, pattern),
        ilike(requests.pickupCountry, pattern),
        ilike(requests.destinationCity, pattern),
        ilike(requests.destinationCountry, pattern)
      )
    );
  }

  try {
    const rows = await db
      .select({
        request: requests,
        customer: profiles,
      })
      .from(requests)
      .innerJoin(profiles, eq(requests.customerProfileId, profiles.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(requests.createdAt));

    const reqIds = rows.map((r) => r.request.id);
    const activeShipments =
      reqIds.length > 0
        ? await db
            .select()
            .from(shipments)
            .where(
              and(
                inArray(shipments.requestId, reqIds),
                inArray(shipments.stage, ["assigned", "picked_up", "delivered"])
              )
            )
        : [];

    const activeByRequestId = new Map(
      activeShipments.map((s) => [s.requestId, s])
    );

    return jsonNoStore({
      requests: rows.map((r) => ({
        ...r,
        activeShipment: activeByRequestId.get(r.request.id) ?? null,
      })),
    });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/requests:GET", err);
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

  const parsed = adminRequestCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  const [customer] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, parsed.data.customerProfileId))
    .limit(1);

  if (!customer) {
    return jsonError("Selected customer account was not found.", 404);
  }
  if (customer.role !== "customer") {
    return jsonError(
      "Requests can only be created for accounts with the Customer role.",
      400
    );
  }
  if (customer.status !== "active") {
    return jsonError("Cannot create a request for a deactivated account.", 409);
  }

  try {
    const created = await createRequestRecord(db, {
      ...parsed.data,
      customerProfileId: customer.id,
    });

    if (parsed.data.adminNotes) {
      await db
        .update(requests)
        .set({ adminNotes: parsed.data.adminNotes })
        .where(eq(requests.id, created.id));
    }

    return jsonNoStore({ request: created }, { status: 201 });
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, {
        code: err.code,
        fieldErrors: err.fieldErrors,
      });
    }
    return handleUnexpectedApiError("api/admin/requests:POST", err);
  }
}
