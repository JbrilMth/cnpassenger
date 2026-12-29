import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { requests } from "@/db/schema";
import { requireApiRole } from "@/lib/auth/session";
import { createRequestRecord, DomainError } from "@/lib/domain/shipments";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { requestCreateSchema } from "@/lib/validation/schemas";

const CUSTOMER_REQUEST_COLUMNS = {
  id: requests.id,
  referenceCode: requests.referenceCode,
  pickupCountry: requests.pickupCountry,
  pickupCountryCode: requests.pickupCountryCode,
  pickupCity: requests.pickupCity,
  pickupAddress: requests.pickupAddress,
  destinationCountry: requests.destinationCountry,
  destinationCountryCode: requests.destinationCountryCode,
  destinationCity: requests.destinationCity,
  destinationAddress: requests.destinationAddress,
  goodsDescription: requests.goodsDescription,
  requestedWeightKg: requests.requestedWeightKg,
  status: requests.status,
  createdAt: requests.createdAt,
  updatedAt: requests.updatedAt,
} as const;

function serializePublicRequest(req: typeof requests.$inferSelect) {
  return {
    id: req.id,
    referenceCode: req.referenceCode,
    pickupCountry: req.pickupCountry,
    pickupCountryCode: req.pickupCountryCode,
    pickupCity: req.pickupCity,
    pickupAddress: req.pickupAddress,
    destinationCountry: req.destinationCountry,
    destinationCountryCode: req.destinationCountryCode,
    destinationCity: req.destinationCity,
    destinationAddress: req.destinationAddress,
    goodsDescription: req.goodsDescription,
    requestedWeightKg: req.requestedWeightKg,
    status: req.status,
    createdAt: req.createdAt,
    updatedAt: req.updatedAt,
  };
}

export async function GET() {
  const auth = await requireApiRole(["customer"]);
  if (!auth.ok) return auth.response;

  try {
    const rows = await db
      .select(CUSTOMER_REQUEST_COLUMNS)
      .from(requests)
      .where(eq(requests.customerProfileId, auth.profile.id))
      .orderBy(desc(requests.createdAt));

    return jsonNoStore({ requests: rows });
  } catch (err) {
    return handleUnexpectedApiError("api/customer/requests:GET", err);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiRole(["customer"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = requestCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Please correct the highlighted fields.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const created = await createRequestRecord(db, {
      ...parsed.data,
      customerProfileId: auth.profile.id,
    });
    return jsonNoStore(
      { request: serializePublicRequest(created) },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, {
        code: err.code,
        fieldErrors: err.fieldErrors,
      });
    }
    return handleUnexpectedApiError("api/customer/requests:POST", err);
  }
}
