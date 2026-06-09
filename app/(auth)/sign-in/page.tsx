"use client";

import { useState, useEffect, Suspense } from "react";
import { signIn } from "next-auth/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { toast } from "sonner";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { signInWithGoogle } from "@/actions/auth";
import { GoogleLogo } from "@/components/ui/google-logo";


// ─── Inner component that uses useSearchParams ─────────────────────────────────
function SignInForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    const error = searchParams.get("error");
    const verified = searchParams.get("verified");

    if (verified === "true") {
      toast.success("Email verified! You can now sign in.");
    } else if (error === "invalid-token") {
      toast.error("Verification link is invalid or expired. Please sign up again.");
    } else if (error === "EMAIL_NOT_VERIFIED") {
      toast.error("Please verify your email before signing in.");
    } else if (error) {
      toast.error("Sign in failed. Please try again.");
    }
  }, [searchParams]);

  async function handleCredentialsSignIn(e: React.FormEvent) {
    e.preventDefault();
    setIsPending(true);
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error === "EMAIL_NOT_VERIFIED") {
        toast.error("Please verify your email before signing in.");
      } else if (result?.error) {
        toast.error("Invalid email or password.");
      } else if (result?.ok) {
        window.location.href = "/workspace";
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <FieldGroup>
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-2xl font-bold">Sign in</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Enter your credentials to access the SolarX dashboard
          </p>
        </div>

        {/* Google sign-in */}
        <form action={signInWithGoogle} className="w-full">
          <Button
            type="submit"
            variant="outline"
            className="w-full flex items-center gap-3 cursor-pointer"
            disabled={isPending}
          >
            <GoogleLogo />
            Continue with Google
          </Button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <div className="flex-1 h-px bg-border" />
          <span>or sign in with email</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* Credential form */}
        <form onSubmit={handleCredentialsSignIn} className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="email">Email Address</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="name@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isPending}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"
              name="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isPending}
            />
          </Field>
          <Field>
            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Signing In…</>
              ) : (
                "Sign In"
              )}
            </Button>
          </Field>
        </form>

        <div className="text-center text-sm">
          Don&apos;t have an account?{" "}
          <Link href="/sign-up" className="underline underline-offset-4">
            Sign up
          </Link>
        </div>
      </FieldGroup>
    </div>
  );
}

// ─── Page export wraps the form in Suspense (required by Next.js for useSearchParams) ─
export default function SignInPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-bg-surface" />}>
      <SignInForm />
    </Suspense>
  );
}
