import { ilike } from "drizzle-orm";
import { db } from "@/db";
import {
  currencyExchangeRequests,
  requests,
  shipments,
  trips,
} from "@/db/schema";
import { requireAdminApi } from "@/lib/auth/session";
import { buildAdminHref } from "@/lib/config/admin-href";
import { parseAdminReference } from "@/lib/domain/admin-queue";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, jsonNoStore } from "@/lib/http/responses";

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const rawRef = searchParams.get("ref")?.trim() ?? "";

  if (!rawRef) {
    return jsonError(
      "Enter a reference such as RD-0001, EWT-0001, SHP-0001, or FX-0001.",
      400
    );
  }

  const parsed = parseAdminReference(rawRef);
  if (!parsed) {
    return jsonError(
      `Invalid reference "${rawRef}". Use RD-, EWT-, SHP-, or FX- followed by numbers.`,
      400
    );
  }

  try {
    if (parsed.kind === "request") {
      const [row] = await db
        .select({ id: requests.id, referenceCode: requests.referenceCode })
        .from(requests)
        .where(ilike(requests.referenceCode, parsed.normalized))
        .limit(1);
      if (!row) {
        return jsonError(
          `Delivery request ${parsed.normalized} not found.`,
          404
        );
      }
      return jsonNoStore({
        kind: "request",
        referenceCode: row.referenceCode,
        href: buildAdminHref(auth.adminBasePath, `/requests/${row.id}`),
      });
    }

    if (parsed.kind === "trip") {
      const [row] = await db
        .select({ id: trips.id, referenceCode: trips.referenceCode })
        .from(trips)
        .where(ilike(trips.referenceCode, parsed.normalized))
        .limit(1);
      if (!row) {
        return jsonError(`Traveler trip ${parsed.normalized} not found.`, 404);
      }
      return jsonNoStore({
        kind: "trip",
        referenceCode: row.referenceCode,
        href: buildAdminHref(auth.adminBasePath, `/trips/${row.id}`),
      });
    }

    if (parsed.kind === "shipment") {
      const [row] = await db
        .select({ id: shipments.id, referenceCode: shipments.referenceCode })
        .from(shipments)
        .where(ilike(shipments.referenceCode, parsed.normalized))
        .limit(1);
      if (!row) {
        return jsonError(`Shipment ${parsed.normalized} not found.`, 404);
      }
      return jsonNoStore({
        kind: "shipment",
        referenceCode: row.referenceCode,
        href: buildAdminHref(auth.adminBasePath, `/shipments/${row.id}`),
      });
    }

    const [row] = await db
      .select({
        id: currencyExchangeRequests.id,
        referenceCode: currencyExchangeRequests.referenceCode,
      })
      .from(currencyExchangeRequests)
      .where(ilike(currencyExchangeRequests.referenceCode, parsed.normalized))
      .limit(1);

    if (!row) {
      return jsonError(`Currency exchange ${parsed.normalized} not found.`, 404);
    }

    return jsonNoStore({
      kind: "exchange",
      referenceCode: row.referenceCode,
      href: buildAdminHref(auth.adminBasePath, `/currency-exchange/${row.id}`),
    });
  } catch (err) {
    return handleUnexpectedApiError("api/admin/lookup", err);
  }
}
