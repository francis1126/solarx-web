"use server";

import { z } from "zod";
import crypto from "crypto";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth/auth";
import { ActionResponse } from "@/lib/types";
import { Device } from "@/lib/generated/prisma";
import { hashPassword } from "@/lib/auth/password";

const ClaimDeviceSchema = z.object({
  serialNumber: z
    .string()
    .min(1, "Serial number is required")
    .regex(/^[A-Za-z0-9:-]+$/, "Invalid characters in serial number"),
  projectId: z.string().min(1, "Project ID is required"),
});

const GetDeviceProvisioningSchema = z.object({
  deviceId: z.string().min(1, "Device ID is required"),
});

const UnclaimDeviceSchema = z.object({
  projectId: z.string().min(1, "Project ID is required"),
});

/**
 * Claims a physical device by registering its serial number and generating a secure MQTT token.
 * Links the device to the user's account and the specified project.
 */
export async function claimDevice(
  serialNumber: string,
  projectId: string
): Promise<ActionResponse<Device & { mqttPassword: string }>> {
  const validation = ClaimDeviceSchema.safeParse({ serialNumber, projectId });
  if (!validation.success) {
    const error = validation.error.issues[0]?.message ?? "Invalid input";
    return { success: false, error };
  }

  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };
    }

    // Verify project ownership
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
      include: { device: true },
    });

    if (!project) {
      return { success: false, error: "Project not found or unauthorized", code: "NOT_FOUND" };
    }

    // Verify that the project doesn't already have a device associated
    if (project.device) {
      return {
        success: false,
        error: "This project already has an associated device. Please remove it first.",
        code: "CONFLICT",
      };
    }

    // Check if device with this serial number is already claimed
    const existingDevice = await prisma.device.findUnique({
      where: { serialNumber },
    });
    if (existingDevice) {
      return {
        success: false,
        error: "This device is already claimed by another user.",
        code: "CONFLICT",
      };
    }

    // Generate a secure random token for MQTTS password
    const mqttPassword = crypto.randomBytes(24).toString("hex");
    const mqttPasswordHash = await hashPassword(mqttPassword);

    // Create Device linked to user and project
    const device = await prisma.device.create({
      data: {
        serialNumber,
        mqttPasswordHash,
        userId,
        projectId,
      },
    });

    return {
      success: true,
      data: {
        ...device,
        mqttPassword, // plaintext token returned once
      } as unknown as Device & { mqttPassword: string }
    };
  } catch (error: unknown) {
    console.error("claimDevice error:", error);
    return {
      success: false,
      error: "Failed to claim device",
      code: "INTERNAL_ERROR",
    };
  }
}

/**
 * Retrieves the provisioning metadata for a device, including the generated MQTT password,
 * MQTT broker URL, and topic prefix.
 */
export async function getDeviceProvisioningData(
  deviceId: string
): Promise<ActionResponse<{ serialNumber: string; token: string; brokerUrl: string }>> {
  const validation = GetDeviceProvisioningSchema.safeParse({ deviceId });
  if (!validation.success) {
    const error = validation.error.issues[0]?.message ?? "Invalid input";
    return { success: false, error };
  }

  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };
    }

    const device = await prisma.device.findUnique({
      where: { id: deviceId },
    });

    if (!device || device.userId !== userId) {
      return { success: false, error: "Device not found or unauthorized", code: "NOT_FOUND" };
    }

    // Read MQTT broker URL configuration
    const brokerUrl = process.env.MQTT_BROKER_URL || "mqtts://broker.solarx.local:8883";

    return {
      success: true,
      data: {
        serialNumber: device.serialNumber,
        token: "", // plaintext token is never read back
        brokerUrl,
      },
    };
  } catch (error: unknown) {
    console.error("getDeviceProvisioningData error:", error);
    return {
      success: false,
      error: "Failed to fetch device provisioning data",
      code: "INTERNAL_ERROR",
    };
  }
}

/**
 * Unclaims/removes the hardware device associated with a project.
 */
export async function unclaimDevice(projectId: string): Promise<ActionResponse<void>> {
  const validation = UnclaimDeviceSchema.safeParse({ projectId });
  if (!validation.success) {
    const error = validation.error.issues[0]?.message ?? "Invalid input";
    return { success: false, error };
  }

  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };
    }

    // Verify project ownership
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
      include: { device: true },
    });

    if (!project) {
      return { success: false, error: "Project not found or unauthorized", code: "NOT_FOUND" };
    }

    if (!project.device) {
      return { success: false, error: "No device associated with this project", code: "NOT_FOUND" };
    }

    // Delete the device
    await prisma.device.delete({
      where: { id: project.device.id },
    });

    return { success: true, data: undefined };
  } catch (error: unknown) {
    console.error("unclaimDevice error:", error);
    return {
      success: false,
      error: "Failed to remove device",
      code: "INTERNAL_ERROR",
    };
  }
}

