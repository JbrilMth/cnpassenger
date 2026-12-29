import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { requests } from "@/db/schema";
import { requireApiRole } from "@/lib/auth/session";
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

  const [req] = await db
    .select()
    .from(requests)
    .where(
      and(eq(requests.id, id), eq(requests.customerProfileId, auth.profile.id))
    )
    .limit(1);

  if (!req) {
    return jsonError("Request not found.", 404);
  }

  return jsonNoStore({
    request: {
      id: req.id,
      referenceCode: req.referenceCode,
      pickupCountry: req.pickupCountry,
      pickupCity: req.pickupCity,
      pickupAddress: req.pickupAddress,
      destinationCountry: req.destinationCountry,
      destinationCity: req.destinationCity,
      destinationAddress: req.destinationAddress,
      goodsDescription: req.goodsDescription,
      requestedWeightKg: req.requestedWeightKg,
      status: req.status,
      createdAt: req.createdAt,
      updatedAt: req.updatedAt,
    },
  });
}
