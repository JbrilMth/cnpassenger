import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { requests } from "@/db/schema";
import { requireApiRole } from "@/lib/auth/session";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["customer"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return jsonError("Request not found.", 404);
  }

  try {
    const [req] = await db
      .select({
        id: requests.id,
        referenceCode: requests.referenceCode,
        pickupCountry: requests.pickupCountry,
        pickupCity: requests.pickupCity,
        pickupAddress: requests.pickupAddress,
        destinationCountry: requests.destinationCountry,
        destinationCity: requests.destinationCity,
        destinationAddress: requests.destinationAddress,
        goodsDescription: requests.goodsDescription,
        requestedWeightKg: requests.requestedWeightKg,
        status: requests.status,
        createdAt: requests.createdAt,
        updatedAt: requests.updatedAt,
      })
      .from(requests)
      .where(
        and(eq(requests.id, id), eq(requests.customerProfileId, auth.profile.id))
      )
      .limit(1);

    if (!req) {
      return jsonError("Request not found.", 404);
    }

    return jsonNoStore({ request: req });
  } catch (err) {
    return handleUnexpectedApiError("api/customer/requests/[id]:GET", err);
  }
}
