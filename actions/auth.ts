"use server";

import { z } from "zod";
import prisma from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { signIn as nextAuthSignIn, nextAuthSignOut } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { ActionResponse } from "@/lib/types";
import { sendVerificationEmail } from "@/lib/auth/email-verification";

export async function signInWithGoogle() {
  await nextAuthSignIn("google", { redirectTo: "/workspace" });
}

const SignUpSchema = z
  .object({
    name: z.string().min(1, "Name is required"),
    email: z.email("Invalid email format"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm password is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/**
 * Registers a new user with email + password.
 * - Hashes password, creates user with emailVerified = null
 * - Creates default project resources (atomically)
 * - Sends a Resend magic-link verification email
 * - Redirects to /verify-email (NOT the dashboard — user must verify first)
 */
export async function signUp(
  prevState: ActionResponse<void> | null,
  formData: FormData
): Promise<ActionResponse<void>> {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  const result = SignUpSchema.safeParse({ name, email, password, confirmPassword });
  if (!result.success) {
    const error = result.error.issues[0]?.message ?? "Invalid input";
    return { success: false, error };
  }

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return { success: false, error: "An account with this email already exists" };
    }

    const passwordHash = await hashPassword(password);

    // Atomically create user and default project resources
    await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          // emailVerified remains null until the user clicks the link
        },
      });

      const newProject = await tx.project.create({
        data: {
          userId: newUser.id,
          name: "My SolarX Station",
          description: "Default solar tracking project",
        },
      });

      await tx.systemConfig.create({
        data: {
          projectId: newProject.id,
          stowWindSpeed: 12.5,
          lowBatteryLevel: 20.0,
          trackingMode: true,
        },
      });

      await tx.telemetrySnapshot.create({
        data: {
          projectId: newProject.id,
          lastWatts: 0.0,
          lastPanelAngle: 0.0,
        },
      });
    });

    // Send verification email (outside transaction — email is best-effort)
    await sendVerificationEmail(email, name);
  } catch (error: unknown) {
    console.error("SignUp error:", error);
    return { success: false, error: "Failed to create account" };
  }

  // Redirect to holding page — no session created yet
  redirect(`/verify-email?email=${encodeURIComponent(email)}`);
}

/**
 * Resends a verification email to the given address.
 * Called from the verify-email holding page's "Resend" button.
 */
export async function resendVerificationEmail(
  email: string
): Promise<ActionResponse<void>> {
  if (!email) return { success: false, error: "Email is required" };

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return { success: false, error: "No account found with this email" };
    if (user.emailVerified) return { success: false, error: "This account is already verified" };

    await sendVerificationEmail(email, user.name);
    return { success: true, data: undefined };
  } catch (error: unknown) {
    console.error("Resend verification error:", error);
    return { success: false, error: "Failed to send email. Please try again." };
  }
}

/**
 * Signs out the current user and redirects to /sign-in.
 * Delegates to NextAuth's signOut which clears the session cookie.
 */
export async function signOut(): Promise<void> {
  await nextAuthSignOut({ redirectTo: "/sign-in" });
}
