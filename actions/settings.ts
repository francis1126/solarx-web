"use server";

// ─── Constants ────────────────────────────────────────────────────────────────────

/** How many times to retry publishing a config payload to the MQTT broker before marking as FAILED. */
const MQTT_MAX_SYNC_ATTEMPTS = 3;

import { z } from "zod";
import { ActionResponse } from "@/lib/types";
import prisma from "@/lib/prisma";
import { SystemConfig } from "@/lib/generated/prisma";
import { telemetryBus } from "@/lib/mqtt";
import { auth } from "@/lib/auth/auth";
import { env } from "@/lib/env";
import { revalidatePath } from "next/cache";
import {
  ProjectDetailsSchema,
  SystemConfigSchema,
  ProjectDetailsPayload,
  SystemConfigPayload
} from "@/lib/validations/settings";

const SetAngleSchema = z.object({
  angle: z.number().int().min(0).max(180),
  projectId: z.string().min(1),
});

/**
 * Updates project metadata (name, description, location)
 */
export async function updateProjectDetails(projectId: string, data: ProjectDetailsPayload): Promise<ActionResponse> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };

    const validated = ProjectDetailsSchema.parse(data);

    await prisma.project.update({
      where: {
        id: projectId,
        userId: userId, // Ensure ownership check is strict
      },
      data: {
        name: validated.name,
        description: validated.description,
        latitude: validated.latitude,
        longitude: validated.longitude,
      },
    });

    revalidatePath("/workspace/settings");
    revalidatePath("/workspace");

    return { success: true, data: undefined };
  } catch (error: unknown) {
    // Prisma error code P2025 = record not found (project doesn't exist or wrong owner)
    const isPrismaNotFoundError =
      error &&
      typeof error === "object" &&
      (error as Record<string, unknown>).code === "P2025";
    if (isPrismaNotFoundError) {
      return { success: false, error: "Project not found", code: "NOT_FOUND" };
    }
    const message = error instanceof Error ? error.message : String(error);
    console.error("Failed to update project details:", message);
    return { success: false, error: "Failed to update project details", code: "INTERNAL_ERROR" };
  }
}

/**
 * Updates hardware thresholds and syncs to MQTT with retry logic
 */
export async function updateSystemConfig(projectId: string, data: SystemConfigPayload): Promise<ActionResponse<boolean>> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };

    const validated = SystemConfigSchema.parse(data);

    const project = await prisma.project.findFirst({
      where: { id: projectId, userId }
    });
    if (!project) return { success: false, error: "Project not found", code: "NOT_FOUND" };

    // 1. Commit to DB first and increment version (or create if missing)
    const updatedConfig = await prisma.systemConfig.upsert({
      where: { projectId: projectId },
      update: {
        stowWindSpeed: validated.stowWindSpeed,
        lowBatteryLevel: validated.lowBatteryLevel,
        trackingMode: validated.trackingMode,
        stowStartTime: validated.stowStartTime,
        stowEndTime: validated.stowEndTime,
        version: { increment: 1 },
        publishStatus: "PENDING",
        publishAttempts: 0,
        lastSyncAttempt: new Date(),
      },
      create: {
        projectId: projectId,
        stowWindSpeed: validated.stowWindSpeed,
        lowBatteryLevel: validated.lowBatteryLevel,
        trackingMode: validated.trackingMode,
        stowStartTime: validated.stowStartTime,
        stowEndTime: validated.stowEndTime,
        version: 1,
        publishStatus: "PENDING",
        publishAttempts: 0,
        lastSyncAttempt: new Date(),
      },
    });

    // 2. Attempt Sync
    const success = await attemptMQTTSync(updatedConfig);

    revalidatePath("/workspace/settings");
    revalidatePath("/workspace");

    return { success: true, data: success };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Failed to update system config:", message);
    return { success: false, error: message || "Failed to update system config" };
  }
}

/**
 * Manual retry for failed MQTT syncs
 */
export async function retrySystemConfigSync(projectId: string): Promise<ActionResponse<boolean>> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };

    const project = await prisma.project.findFirst({
      where: { id: projectId, userId }
    });
    if (!project) return { success: false, error: "Project not found", code: "NOT_FOUND" };

    const config = await prisma.systemConfig.findUnique({
      where: { projectId: projectId },
    });

    if (!config) return { success: false, error: "Configuration not found", code: "NOT_FOUND" };

    const success = await attemptMQTTSync(config);

    revalidatePath("/workspace/settings");
    return { success: true, data: success };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Failed to retry MQTT sync:", message);
    return { success: false, error: message || "Failed to retry MQTT sync" };
  }
}

/**
 * Helper to handle MQTT publish with exponential backoff
 */
async function attemptMQTTSync(config: SystemConfig) {
  let success = false;
  let attempts = 0;

  const payload = JSON.stringify({
    configId: config.id,
    version: config.version,
    stowWindSpeed: config.stowWindSpeed,
    lowBatteryLevel: config.lowBatteryLevel,
    trackingMode: config.trackingMode,
    stowStartTime: config.stowStartTime,
    stowEndTime: config.stowEndTime,
    timestamp: new Date().toISOString(),
  });

  while (attempts < MQTT_MAX_SYNC_ATTEMPTS && !success) {
    attempts++;
    try {
      await telemetryBus.publish(`${env.MQTT_TOPIC_PREFIX}/project/${config.projectId}/commands`, payload);
      success = true;
    } catch (error) {
      console.error(`MQTT sync attempt ${attempts} failed:`, error);
      if (attempts < MQTT_MAX_SYNC_ATTEMPTS) {
        // Exponential backoff: 2s after 1st fail, 4s after 2nd, 8s after 3rd
        const backoffDelayMs = Math.pow(2, attempts) * 1000;
        await new Promise(r => setTimeout(r, backoffDelayMs));
      }
    }
  }

  // Record final status
  await prisma.systemConfig.update({
    where: { id: config.id },
    data: {
      publishStatus: success ? "SUCCESS" : "FAILED",
      publishAttempts: attempts,
      lastSyncAttempt: new Date(),
    },
  });

  return success;
}

/**
 * Publishes an emergency stow command to the namespaced MQTT commands topic
 */
export async function triggerEmergencyStow(projectId: string): Promise<ActionResponse<boolean>> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };

    const project = await prisma.project.findFirst({
      where: { id: projectId, userId }
    });
    if (!project) return { success: false, error: "Project not found", code: "NOT_FOUND" };

    // Publish stow command to MQTT
    const payload = JSON.stringify({
      command: "STOW",
      timestamp: new Date().toISOString(),
    });
    await telemetryBus.publish(`${env.MQTT_TOPIC_PREFIX}/project/${projectId}/commands`, payload);

    return { success: true, data: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Emergency Stow failed:", message);
    return { success: false, error: message || "Failed to trigger stow" };
  }
}

/**
 * Publishes a manual panel angle override command to the namespaced MQTT commands topic
 */
export async function setAngleAction(projectId: string, angle: number): Promise<ActionResponse<boolean>> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };

    const validation = SetAngleSchema.safeParse({ projectId, angle });
    if (!validation.success) {
      return { success: false, error: "Invalid angle. Angle must be an integer between 0 and 180 degrees.", code: "VALIDATION_ERROR" };
    }

    const project = await prisma.project.findFirst({
      where: { id: projectId, userId }
    });
    if (!project) return { success: false, error: "Project not found", code: "NOT_FOUND" };

    // Publish set angle command to MQTT
    const payload = JSON.stringify({
      command: "SET_ANGLE",
      angle,
      timestamp: new Date().toISOString(),
    });
    await telemetryBus.publish(`${env.MQTT_TOPIC_PREFIX}/project/${projectId}/commands`, payload);

    return { success: true, data: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Set Angle failed:", message);
    return { success: false, error: message || "Failed to set panel angle" };
  }
}
