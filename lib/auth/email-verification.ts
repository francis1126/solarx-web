"use server";

import { randomBytes } from "crypto";
import prisma from "@/lib/prisma";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";
const APP_URL = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

/** TTL for the verification link: 1 hour */
const TOKEN_TTL_MS = 60 * 60 * 1000;

/**
 * Generates a secure random token, persists it in VerificationToken, and
 * sends a magic-link email to the user via Resend.
 */
export async function sendVerificationEmail(
  email: string,
  name: string
): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + TOKEN_TTL_MS);

  // Remove any old tokens for that email, then create a new one atomically
  await prisma.$transaction([
    prisma.verificationToken.deleteMany({
      where: { identifier: email },
    }),
    prisma.verificationToken.create({
      data: { identifier: email, token, expires },
    }),
  ]);

  const verifyUrl = `${APP_URL}/api/auth/verify-email?token=${token}&email=${encodeURIComponent(email)}`;

  try {
    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: "Verify your SolarX account",
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px">
          <h2 style="color:#16a34a;margin-bottom:8px">Welcome to SolarX, ${name}!</h2>
          <p style="color:#374151;margin-bottom:24px">
            Click the button below to verify your email address and activate your account.
            This link expires in <strong>1 hour</strong>.
          </p>
          <a href="${verifyUrl}"
             style="display:inline-block;background:#16a34a;color:#fff;font-weight:600;
                    text-decoration:none;padding:12px 28px;border-radius:8px;font-size:15px">
            Verify my email
          </a>
          <p style="color:#9ca3af;margin-top:24px;font-size:12px">
            If you did not create a SolarX account, you can safely ignore this email.
          </p>
        </div>
      `,
    });

    if (error) {
      throw error;
    }
  } catch (err: unknown) {
    console.error("Failed to send verification email via Resend:", err);
    console.log("\n==================================================");
    console.log("DEVELOPMENT VERIFICATION LINK:");
    console.log(verifyUrl);
    console.log("==================================================\n");

    if (process.env.NODE_ENV === "development" || FROM_EMAIL === "onboarding@resend.dev") {
      console.log("Allowing sign-up flow to continue in development/testing mode.");
      return;
    }
    throw err;
  }
}

/**
 * Validates a magic-link token. On success, marks the user as verified and
 * deletes the used token. Returns the user's id and email on success.
 */
export async function verifyEmailToken(
  email: string,
  token: string
): Promise<{ success: true; userId: string; name: string } | { success: false; error: string }> {
  const record = await prisma.verificationToken.findUnique({
    where: { identifier_token: { identifier: email, token } },
  });

  if (!record) {
    return { success: false, error: "Invalid or already-used verification link." };
  }

  if (record.expires < new Date()) {
    await prisma.verificationToken.delete({
      where: { identifier_token: { identifier: email, token } },
    });
    return { success: false, error: "Verification link has expired. Please sign up again." };
  }

  // Mark user as verified and consume the token atomically
  const [user] = await prisma.$transaction([
    prisma.user.update({
      where: { email },
      data: { emailVerified: new Date() },
    }),
    prisma.verificationToken.delete({
      where: { identifier_token: { identifier: email, token } },
    }),
  ]);

  return { success: true, userId: user.id, name: user.name };
}
