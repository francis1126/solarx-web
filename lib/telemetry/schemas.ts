import { z } from "zod/v4";

/**
 * Zod schema for incoming MQTT telemetry payloads.
 * Validates the JSON structure from the ESP32 or mock generator.
 */
export const TelemetryPayloadSchema = z.object({
  /** Output power in watts */
  watts: z.number().min(0).max(10000),
  /** Wind speed in km/h */
  windSpeed: z.number().min(0).max(200),
  /** Panel tilt angle in degrees (0 = flat/stowed, 90 = vertical) */
  panelAngle: z.number().min(0).max(90),
  /** Battery state of charge, percentage */
  batterySoc: z.number().min(0).max(100),
  /** ISO 8601 timestamp */
  timestamp: z.iso.datetime(),
});

export type TelemetryPayload = z.infer<typeof TelemetryPayloadSchema>;

/**
 * A single data point for the power-over-time chart.
 */
export interface ChartDataPoint {
  time: string;
  watts: number;
}
