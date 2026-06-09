"use server";

import { auth } from "@/lib/auth/auth";
import { ActionResponse } from "@/lib/types";
import prisma from "@/lib/prisma";
import { backupSchema, BACKUP_VERSION } from "@/lib/data-service";
import { revalidatePath } from "next/cache";

/**
 * Imports system configuration and alerts from a JSON backup file.
 * Uses a transaction to ensure atomicity.
 */
export async function importBackup(projectId: string, formData: FormData): Promise<ActionResponse<{ count: number }>> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };
  }

  const file = formData.get("backupFile") as File | null;
  if (!file) {
    return { success: false, error: "No file provided", code: "BAD_REQUEST" };
  }

  try {
    const text = await file.text();
    const json = JSON.parse(text);

    const parseResult = backupSchema.safeParse(json);
    if (!parseResult.success) {
      return { success: false, error: "Invalid backup file format", code: "VALIDATION_ERROR" };
    }

    const backup = parseResult.data;

    if (backup.version !== BACKUP_VERSION) {
      return { success: false, error: "Unsupported backup version", code: "VERSION_MISMATCH" };
    }

    // Upsert project and config, then create alerts inside transaction
    const alertCount = await prisma.$transaction(async (tx) => {
      // Check project ownership
      const project = await tx.project.findFirst({
        where: { id: projectId, userId }
      });
      if (!project) throw new Error("Project not found");

      // Update project
      await tx.project.update({
        where: { id: projectId },
        data: {
          name: backup.project.name,
          description: backup.project.description,
          latitude: backup.project.latitude,
          longitude: backup.project.longitude,
        }
      });

      // Upsert config
      await tx.systemConfig.upsert({
        where: { projectId: projectId },
        update: {
          stowWindSpeed: backup.config.stowWindSpeed,
          lowBatteryLevel: backup.config.lowBatteryLevel,
          trackingMode: backup.config.trackingMode,
        },
        create: {
          projectId: project.id,
          stowWindSpeed: backup.config.stowWindSpeed,
          lowBatteryLevel: backup.config.lowBatteryLevel,
          trackingMode: backup.config.trackingMode,
        }
      });

      // Handle alerts
      if (backup.alerts.length > 0) {
        await tx.maintenanceAlert.createMany({
          data: backup.alerts.map(a => ({
            projectId: project.id,
            type: a.type,
            severity: a.severity,
            message: a.message,
            resolved: a.resolved,
            activeKey: a.resolved ? null : a.type,
            createdAt: new Date(a.createdAt),
          })),
          skipDuplicates: true,
        });
      }

      return backup.alerts.length;
    });

    revalidatePath("/workspace/settings");
    revalidatePath("/workspace/analysis");

    return { success: true, data: { count: alertCount } };
  } catch (error) {
    console.error("Import error:", error);
    return { success: false, error: error instanceof Error ? error.message : "Failed to process backup file" };
  }
}
