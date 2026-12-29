import { db } from "@/db";
import { createExchangeRequest } from "@/lib/domain/exchange";
import { DomainError } from "@/lib/domain/shipments";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { checkRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { jsonError, jsonNoStore } from "@/lib/http/responses";
import { resolveLocaleFromRequest } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { currencyExchangeCreateSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const locale = resolveLocaleFromRequest(request);
  const tErrors = getMessages(locale).exchangePage.errors;

  const ip = getClientIp(request);
  const limitResult = checkRateLimit({
    key: `fx:submit:${ip}`,
    limit: 12,
    windowMs: 10 * 60 * 1000,
  });

  if (!limitResult.allowed) {
    return jsonError(tErrors.rateLimitError, 429, {
      code: "RATE_LIMITED",
      retryAfterSeconds: limitResult.retryAfterSeconds,
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(
      locale === "fr"
        ? "Corps de requête JSON invalide."
        : "Invalid JSON request body.",
      400,
      { code: "INVALID_JSON" }
    );
  }

  const parsed = currencyExchangeCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(tErrors.fixHighlightedFields, 400, {
      code: "VALIDATION_ERROR",
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const confirmation = await createExchangeRequest(db, parsed.data);
    return jsonNoStore({ confirmation }, { status: 201 });
  } catch (err) {
    if (err instanceof DomainError) {
      let localizedMessage = err.message;
      if (locale === "fr") {
        if (err.code === "IDEMPOTENCY_CONFLICT") {
          localizedMessage = tErrors.idempotencyConflict;
        } else if (err.code === "INVALID_CURRENCY_PAIR") {
          localizedMessage = tErrors.invalidPair;
        } else if (err.code === "INVALID_AMOUNT") {
          localizedMessage = tErrors.invalidAmount;
        }
      }
      return jsonError(localizedMessage, err.statusCode, {
        code: err.code,
        fieldErrors: err.fieldErrors,
      });
    }
    return handleUnexpectedApiError("api/currency-exchange:POST", err);
  }
}
