import { NextResponse, type NextRequest } from "next/server";
import { getAuth, isNeonAuthConfigured } from "@/lib/auth/server";
import { verifyActiveAdminFromCookieHeader } from "@/lib/auth/session";
import { matchesConfiguredAdminSegment } from "@/lib/config/admin-path";
import { PRIVATE_NO_STORE_HEADERS } from "@/lib/http/responses";

const PUBLIC_EXACT_PATHS = new Set([
  "/",
  "/send-an-item",
  "/for-travelers",
  "/currency-exchange",
  "/privacy",
]);

const PRIVATE_WORKSPACE_PREFIXES = [
  "/traveler",
  "/customer",
  "/onboarding",
  "/profile",
];

const NO_STORE_PUBLIC_PREFIXES = ["/auth", "/apply"];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function applyPrivateResponseHeaders(response: NextResponse): NextResponse {
  response.headers.set(
    "Cache-Control",
    PRIVATE_NO_STORE_HEADERS["Cache-Control"]
  );
  response.headers.set("Pragma", PRIVATE_NO_STORE_HEADERS.Pragma);
  response.headers.set("Vary", PRIVATE_NO_STORE_HEADERS.Vary);
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

function rewriteToNotFound(request: NextRequest): NextResponse {
  // Rewrite to a 2-segment path that matches no route in app/, ensuring Next.js
  // serves its ordinary 404 page with a true HTTP 404 status and zero admin HTML.
  const url = new URL("/_cnp_not_found/404", request.url);
  const response = NextResponse.rewrite(url);
  return applyPrivateResponseHeaders(response);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_EXACT_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  if (NO_STORE_PUBLIC_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))) {
    return applyPrivateResponseHeaders(NextResponse.next());
  }

  if (
    PRIVATE_WORKSPACE_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))
  ) {
    if (!isNeonAuthConfigured()) {
      const url = new URL("/auth/sign-in", request.url);
      url.searchParams.set("error", "auth_unconfigured");
      return applyPrivateResponseHeaders(NextResponse.redirect(url));
    }

    const middleware = getAuth().middleware({
      loginUrl: "/auth/sign-in",
    });
    const response = await middleware(request);
    return applyPrivateResponseHeaders(response);
  }

  // Explicitly block the retired /admin path and all nested paths with an ordinary 404.
  if (matchesPrefix(pathname, "/admin")) {
    return rewriteToNotFound(request);
  }

  const firstSegment = pathname.slice(1).split("/")[0] ?? "";
  if (!matchesConfiguredAdminSegment(firstSegment)) {
    return rewriteToNotFound(request);
  }

  const cookieHeader = request.headers.get("cookie") ?? "";
  const origin = request.nextUrl.origin;
  const isAuthorizedAdmin = await verifyActiveAdminFromCookieHeader(
    cookieHeader,
    origin
  );

  if (!isAuthorizedAdmin) {
    return rewriteToNotFound(request);
  }

  return applyPrivateResponseHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|images/).*)",
  ],
};
