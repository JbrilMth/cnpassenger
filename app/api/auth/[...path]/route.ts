import { getAuth, isNeonAuthConfigured } from "@/lib/auth/server";
import { handleUnexpectedApiError } from "@/lib/http/error-redaction";
import { jsonError, PRIVATE_NO_STORE_HEADERS } from "@/lib/http/responses";

type AuthRouteContext = {
  params: Promise<{ path: string[] }>;
};

function isManagedAdminAuthPath(segments: string[]): boolean {
  const first = segments.find((s) => s.trim().length > 0)?.trim().toLowerCase();
  return first === "admin";
}

function withNoStoreHeaders(upstream: Response): Response {
  const headers = new Headers(upstream.headers);
  headers.set("Cache-Control", PRIVATE_NO_STORE_HEADERS["Cache-Control"]);
  headers.set("Pragma", PRIVATE_NO_STORE_HEADERS.Pragma);
  headers.set("Vary", PRIVATE_NO_STORE_HEADERS.Vary);
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
}

async function handleAuthMethod(
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH",
  request: Request,
  context: AuthRouteContext
) {
  if (!isNeonAuthConfigured()) {
    return jsonError("Authentication service is temporarily unavailable.", 503);
  }

  const { path } = await context.params;
  if (isManagedAdminAuthPath(path ?? [])) {
    return jsonError(
      "Direct access to managed auth admin endpoints is disabled.",
      403
    );
  }

  try {
    const handlers = getAuth().handler();
    const response = await handlers[method](request, context);
    return withNoStoreHeaders(response);
  } catch (err) {
    return handleUnexpectedApiError("api/auth", err);
  }
}

export async function GET(request: Request, context: AuthRouteContext) {
  return handleAuthMethod("GET", request, context);
}

export async function POST(request: Request, context: AuthRouteContext) {
  return handleAuthMethod("POST", request, context);
}

export async function PUT(request: Request, context: AuthRouteContext) {
  return handleAuthMethod("PUT", request, context);
}

export async function DELETE(request: Request, context: AuthRouteContext) {
  return handleAuthMethod("DELETE", request, context);
}

export async function PATCH(request: Request, context: AuthRouteContext) {
  return handleAuthMethod("PATCH", request, context);
}
