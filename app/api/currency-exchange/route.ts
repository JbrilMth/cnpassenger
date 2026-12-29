import { db } from "@/db";
import { createExchangeRequest } from "@/lib/domain/exchange";
import { DomainError } from "@/lib/domain/shipments";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { checkRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { currencyExchangeCreateSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limitResult = checkRateLimit({
    key: `fx:submit:${ip}`,
    limit: 12,
    windowMs: 10 * 60 * 1000,
  });

  if (!limitResult.allowed) {
    return jsonError(
      "Too many exchange requests from this connection. Please wait a few minutes and try again.",
      429,
      {
        retryAfterSeconds: limitResult.retryAfterSeconds,
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = currencyExchangeCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Please correct the highlighted fields.", 400, {
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const confirmation = await createExchangeRequest(db, parsed.data);
    return jsonNoStore({ confirmation }, { status: 201 });
  } catch (err) {
    if (err instanceof DomainError) {
      return jsonError(err.message, err.statusCode, {
        code: err.code,
        fieldErrors: err.fieldErrors,
      });
    }
    return handleUnexpectedApiError("api/currency-exchange:POST", err);
  }
}
