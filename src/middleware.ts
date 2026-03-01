import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

/**
 * next-intl middleware for locale detection and routing.
 * Only applied to marketing routes (not dashboard, API, etc.).
 */
const intlMiddleware = createIntlMiddleware(routing);

/**
 * Paths that should NOT be handled by the i18n middleware.
 * These include: dashboard, API routes, auth pages, chat, widget, static files.
 */
function isNonLocalizedPath(pathname: string): boolean {
  return (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up") ||
    pathname.startsWith("/chat/") ||
    pathname === "/widget.js" ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  );
}

/**
 * Middleware handling:
 * 1. i18n locale routing for marketing pages
 * 2. Dashboard auth protection (redirect to /sign-in)
 * 3. Dynamic X-Frame-Options for /chat/:slug routes (embed vs. standard)
 * 4. Strict CSP for /dashboard routes
 * 5. CORS headers for /api/chat
 * 6. Cache-Control for /widget.js
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // -----------------------------------------------------------------------
  // /dashboard/* -- Auth protection + strict CSP
  // -----------------------------------------------------------------------
  if (pathname.startsWith("/dashboard")) {
    const sessionCookie = getSessionCookie(request);

    if (!sessionCookie) {
      const signInUrl = new URL("/sign-in", request.url);
      signInUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
      return NextResponse.redirect(signInUrl);
    }

    const response = NextResponse.next();

    // Strict CSP for dashboard
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set(
      "Content-Security-Policy",
      "default-src 'self'; " +
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
        "style-src 'self' 'unsafe-inline'; " +
        "img-src 'self' data: blob:; " +
        "font-src 'self' data:; " +
        "connect-src 'self' https://*.neondb.tech https://*.upstash.io; " +
        "frame-src 'none'; " +
        "object-src 'none'; " +
        "base-uri 'self';"
    );
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

    return response;
  }

  // -----------------------------------------------------------------------
  // /chat/* -- Dynamic X-Frame-Options based on ?embed=true
  // -----------------------------------------------------------------------
  if (pathname.startsWith("/chat/")) {
    const response = NextResponse.next();
    const isEmbed = request.nextUrl.searchParams.get("embed") === "true";

    if (isEmbed) {
      // Allow iframe embedding from any origin
      response.headers.delete("X-Frame-Options");
      response.headers.set(
        "Content-Security-Policy",
        "frame-ancestors *;"
      );
    } else {
      // Prevent iframe embedding for standard chat page
      response.headers.set("X-Frame-Options", "DENY");
      response.headers.set(
        "Content-Security-Policy",
        "frame-ancestors 'none';"
      );
    }

    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  }

  // -----------------------------------------------------------------------
  // /api/chat -- CORS headers (allow cross-origin requests from widgets)
  // -----------------------------------------------------------------------
  if (pathname === "/api/chat") {
    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return new NextResponse(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          "X-Data-Privacy": "eu",
        },
      });
    }

    // Add CORS headers to actual request
    const response = NextResponse.next();
    response.headers.set("Access-Control-Allow-Origin", "*");
    response.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type");
    response.headers.set("X-Data-Privacy", "eu");
    return response;
  }

  // -----------------------------------------------------------------------
  // /widget.js -- Cache-Control + CORS
  // -----------------------------------------------------------------------
  if (pathname === "/widget.js") {
    const response = NextResponse.next();
    response.headers.set("Access-Control-Allow-Origin", "*");
    response.headers.set("Cache-Control", "public, max-age=3600");
    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  }

  // -----------------------------------------------------------------------
  // Marketing pages -- i18n locale routing
  // -----------------------------------------------------------------------
  if (!isNonLocalizedPath(pathname)) {
    return intlMiddleware(request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Match all paths except static files and internal Next.js paths
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
