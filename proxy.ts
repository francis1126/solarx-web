import { auth } from "@/lib/auth/auth";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Route protection middleware (NextAuth v5).
 * Renamed to `proxy` as required by Next.js 16's middleware renaming convention.
 */
export async function proxy(request: NextRequest) {
  // Handle stale-session redirect (clears cookie and sends to sign-in)
  const stale = request.nextUrl.searchParams.get("stale");
  if (stale === "true") {
    const response = NextResponse.redirect(new URL("/sign-in", request.url));
    response.cookies.delete("authjs.session-token");
    response.cookies.delete("__Secure-authjs.session-token");
    return response;
  }

  const session = await auth();
  const { pathname } = request.nextUrl;

  const isAuthPage =
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up") ||
    pathname.startsWith("/verify-email");

  const isProtectedPage =
    pathname.startsWith("/workspace") ||
    pathname.startsWith("/api/data");

  const isAuthenticatedUser = session !== null;

  // Redirect unauthenticated users from protected routes
  if (isProtectedPage && !isAuthenticatedUser) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  // Block unverified credential users from the dashboard
  // (Google OAuth users always have emailVerified set by the provider)
  if (isProtectedPage && isAuthenticatedUser) {
    const user = session.user as { emailVerified?: Date | null } & typeof session.user;
    if (user.emailVerified === null || user.emailVerified === undefined) {
      const email = session.user?.email ?? "";
      return NextResponse.redirect(
        new URL(`/verify-email?email=${encodeURIComponent(email)}`, request.url)
      );
    }
  }

  // Redirect already-authenticated users away from auth pages
  if (isAuthPage && isAuthenticatedUser) {
    const user = session.user as { emailVerified?: Date | null } & typeof session.user;
    const isVerified = user.emailVerified !== null && user.emailVerified !== undefined;

    if (isVerified) {
      return NextResponse.redirect(new URL("/workspace", request.url));
    } else {
      // If the user is authenticated but not verified, they must stay on /verify-email.
      // If they try to go to /sign-in or /sign-up, redirect them to /verify-email.
      if (pathname !== "/verify-email") {
        const email = session.user?.email ?? "";
        return NextResponse.redirect(
          new URL(`/verify-email?email=${encodeURIComponent(email)}`, request.url)
        );
      }
    }
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
