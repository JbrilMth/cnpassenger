import { NextResponse, type NextRequest } from "next/server";
import { getAuth, isNeonAuthConfigured } from "@/lib/auth/server";

export async function proxy(request: NextRequest) {
  if (!isNeonAuthConfigured()) {
    const url = new URL("/auth/sign-in", request.url);
    url.searchParams.set("error", "auth_unconfigured");
    return NextResponse.redirect(url);
  }

  const middleware = getAuth().middleware({
    loginUrl: "/auth/sign-in",
  });

  return middleware(request);
}

export const config = {
  matcher: [
    "/traveler/:path*",
    "/customer/:path*",
    "/admin/:path*",
    "/onboarding/:path*",
    "/profile/:path*",
  ],
};
