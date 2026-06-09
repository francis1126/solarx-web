import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";

/**
 * API route to authenticate MQTT device connections.
 * This is called as a webhook by the MQTT broker (e.g. Mosquitto dynamic security or custom auth plugin).
 * Accepts username (serialNumber) and password (secure token).
 */
export async function POST(request: Request) {
  try {
    let rawUsername: unknown;
    let rawPassword: unknown;

    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/x-www-form-urlencoded")) {
      const formData = await request.formData();
      rawUsername = formData.get("username");
      rawPassword = formData.get("password");
    } else {
      const body = await request.json().catch(() => ({}));
      rawUsername = body.username;
      rawPassword = body.password;
    }

    if (rawUsername === undefined || rawPassword === undefined || rawUsername === null || rawPassword === null) {
      return NextResponse.json(
        { authenticated: false, error: "Missing username or password" },
        { status: 400 }
      );
    }

    if (typeof rawUsername !== "string" || typeof rawPassword !== "string") {
      return NextResponse.json(
        { authenticated: false, error: "Invalid parameter types" },
        { status: 400 }
      );
    }

    const username = rawUsername;
    const password = rawPassword;

    if (!username || !password) {
      return NextResponse.json(
        { authenticated: false, error: "Missing username or password" },
        { status: 400 }
      );
    }

    if (typeof username !== "string" || typeof password !== "string") {
      return NextResponse.json(
        { authenticated: false, error: "Invalid parameter types" },
        { status: 400 }
      );
    }

    const device = await prisma.device.findUnique({
      where: { serialNumber: username },
    });

    if (device && await verifyPassword(password, device.mqttPasswordHash)) {
      return NextResponse.json({ authenticated: true }, { status: 200 });
    }

    return NextResponse.json(
      { authenticated: false, error: "Invalid credentials" },
      { status: 401 }
    );
  } catch (error: unknown) {
    console.error("MQTT Auth webhook error:", error);
    return NextResponse.json(
      { authenticated: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
