import { type NextRequest, NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/auth/email-verification";

/**
 * GET /api/auth/verify-email?token=...&email=...
 *
 * Validates the magic-link token. On success, redirects to /sign-in with a
 * ?verified=true param so the sign-in page can show a success toast.
 * On failure, redirects to /sign-in?error=invalid-token.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");
  const email = searchParams.get("email");

  if (!token || !email) {
    return NextResponse.redirect(new URL("/sign-in?error=invalid-token", request.url));
  }

  const result = await verifyEmailToken(email, token);

  if (!result.success) {
    return NextResponse.redirect(new URL("/sign-in?error=invalid-token", request.url));
  }

  // Verification succeeded — send to sign-in with a success flag so
  // the page shows a "Account verified! Please sign in." toast.
  return NextResponse.redirect(new URL("/sign-in?verified=true", request.url));
}
