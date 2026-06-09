"use client";

import { useState, useEffect, Suspense } from "react";
import { Mail, RefreshCw, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resendVerificationEmail, signOut } from "@/actions/auth";
import { toast } from "sonner";

// ─── Inner component that reads useSearchParams ────────────────────────────────
function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const [isSending, setIsSending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  async function handleResend() {
    if (resendCooldown > 0 || !email) return;
    setIsSending(true);
    try {
      const result = await resendVerificationEmail(email);
      if (result.success) {
        toast.success("Verification email sent! Check your inbox.");
        setResendCooldown(60);
      } else {
        toast.error(result.error ?? "Failed to resend email.");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSending(false);
    }
  }

  async function handleBackToSignIn() {
    setIsSigningOut(true);
    try {
      await signOut();
    } catch {
      window.location.href = "/sign-in";
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      {/* Icon */}
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-primary/10">
        <Mail className="h-8 w-8 text-accent-primary" />
      </div>

      {/* Heading */}
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-text-primary">Check your inbox</h1>
        <div className="text-sm text-text-muted max-w-sm">
          <p>
            We sent a verification link to{" "}
            {email ? (
              <strong className="text-text-primary block mt-1.5 break-all">{email}</strong>
            ) : (
              "your email address"
            )}
            .
          </p>
          <p className="mt-2 text-balance">
            Click the link in the email to activate your account.
          </p>
        </div>
      </div>

      {/* Tips */}
      <div className="flex flex-col gap-2 text-left w-full max-w-xs">
        {[
          "Check your spam or junk folder",
          "The link expires in 1 hour",
          "You can request a new link below",
        ].map((tip) => (
          <div key={tip} className="flex items-start gap-2 text-xs text-text-muted">
            <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-accent-primary/70" />
            <span>{tip}</span>
          </div>
        ))}
      </div>

      {/* Resend button */}
      <Button
        onClick={handleResend}
        disabled={isSending || resendCooldown > 0 || !email}
        variant="outline"
        className="w-full"
      >
        {isSending ? (
          <><RefreshCw className="mr-2 h-4 w-4 animate-spin" />Sending…</>
        ) : resendCooldown > 0 ? (
          `Resend in ${resendCooldown}s`
        ) : (
          <><RefreshCw className="mr-2 h-4 w-4" />Resend verification email</>
        )}
      </Button>

      {/* Back to sign-in */}
      <button
        onClick={handleBackToSignIn}
        disabled={isSigningOut}
        className="flex items-center gap-1.5 text-sm text-text-muted hover:text-accent-primary transition-colors disabled:opacity-50 cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {isSigningOut ? "Signing out..." : "Back to sign in"}
      </button>
    </div>
  );
}

// ─── Page export wraps content in Suspense (required for useSearchParams) ──────
export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-bg-surface" />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
