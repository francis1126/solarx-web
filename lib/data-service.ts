import { z } from "zod";
import { AlertType, AlertSeverity } from "@/lib/generated/prisma";

export const BACKUP_VERSION = 1;

export const backupSchema = z.object({
  version: z.number(),
  timestamp: z.string(),
  project: z.object({
    name: z.string(),
    description: z.string().nullable().optional(),
    latitude: z.number().nullable().optional(),
    longitude: z.number().nullable().optional(),
  }),
  config: z.object({
    stowWindSpeed: z.number(),
    lowBatteryLevel: z.number(),
    trackingMode: z.boolean(),
  }),
  alerts: z.array(z.object({
    type: z.nativeEnum(AlertType),
    severity: z.nativeEnum(AlertSeverity),
    message: z.string(),
    resolved: z.boolean(),
    createdAt: z.string(),
  }))
});

export type SolarXBackup = z.infer<typeof backupSchema>;
