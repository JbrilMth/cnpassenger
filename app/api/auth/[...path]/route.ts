import { getAuth, isNeonAuthConfigured } from "@/lib/auth/server";
import { NextResponse } from "next/server";

type AuthRouteContext = {
  params: Promise<{ path: string[] }>;
};

async function handleAuthMethod(
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH",
  request: Request,
  context: AuthRouteContext
) {
  if (!isNeonAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "Neon Auth is not configured. Set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET in .env.local.",
      },
      { status: 503 }
    );
  }

  const handlers = getAuth().handler();
  return handlers[method](request, context);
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
