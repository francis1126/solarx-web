import { z } from "zod";

/**
 * Zod schemas for system configuration validation.
 * These are shared between client-side forms and server actions.
 */

export const ProjectDetailsSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
});

export const SystemConfigSchema = z.object({
  stowWindSpeed: z.number()
    .min(0, "Wind speed must be at least 0")
    .max(60, "Wind speed cannot exceed 60 m/s")
    .transform(val => Math.round(val * 100) / 100),
  lowBatteryLevel: z.number()
    .min(0, "Battery level must be at least 0")
    .max(100, "Battery level cannot exceed 100%")
    .transform(val => Math.round(val * 10) / 10),
  trackingMode: z.boolean(),
  stowStartTime: z.string().regex(/^\d{2}:\d{2}$/, "Time must be in HH:mm format").nullable().optional(),
  stowEndTime: z.string().regex(/^\d{2}:\d{2}$/, "Time must be in HH:mm format").nullable().optional(),
}).refine(
  (data) => {
    const start = data.stowStartTime;
    const end = data.stowEndTime;
    if (!start && !end) return true;
    if (start && end) {
      const [startH, startM] = start.split(":").map(Number);
      const [endH, endM] = end.split(":").map(Number);
      return endH * 60 + endM > startH * 60 + startM;
    }
    return false;
  },
  {
    message: "End time must be after start time, and both times must be set or both empty",
    path: ["stowEndTime"],
  }
);

export type ProjectDetailsPayload = z.infer<typeof ProjectDetailsSchema>;
export type SystemConfigPayload = z.infer<typeof SystemConfigSchema>;
