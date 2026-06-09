"use client";

import { useActionState, useEffect } from "react";
import { signUp, signInWithGoogle } from "@/actions/auth";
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
import { GoogleLogo } from "@/components/ui/google-logo";


export default function SignUpPage() {
  const [state, formAction, isPending] = useActionState(signUp, null);

  useEffect(() => {
    if (state && !state.success && state.error) {
      toast.error(state.error);
    }
  }, [state]);

  return (
    <div className="flex flex-col gap-6">
      <FieldGroup>
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-2xl font-bold">Create an account</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Get started with SolarX monitoring and tracking
          </p>
        </div>

        {/* Google sign-up */}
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
          <span>or sign up with email</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* Credential form */}
        <form action={formAction} className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="name">Full Name</FieldLabel>
            <Input
              id="name"
              name="name"
              type="text"
              placeholder="John Doe"
              required
              disabled={isPending}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="email">Email Address</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="name@example.com"
              required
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
              disabled={isPending}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="confirmPassword">Confirm Password</FieldLabel>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              disabled={isPending}
            />
          </Field>
          <Field>
            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Account…
                </>
              ) : (
                "Create Account"
              )}
            </Button>
          </Field>
        </form>

        <div className="text-center text-sm">
          Already have an account?{" "}
          <Link href="/sign-in" className="underline underline-offset-4">
            Sign in
          </Link>
        </div>
      </FieldGroup>
    </div>
  );
}
