we will removing the INA219 power monitor, the MPU6050 gyroscope, and standard photoresistor arrays on the hardware side

Applying the Broke-Engine software-only optimization strategy allows you to skip purchasing the INA219 power monitor, the MPU6050 gyroscope, and standard photoresistor arrays. Because your layout splits telemetry ingestion cleanly from the user interface using a central event emitter pattern (lib/mqtt.ts), zero client-side UI files (live-chart.tsx, widgets, grids) need to be rewritten. They will continue to consume the data metrics normally.However, because your tracking data shifts from reading strict hardware chips to executing timed estimation math loops over a simple analog voltage divider, you need to modify the underlying data modeling and verification thresholds inside your Next.js workspace server files.Here is the exact code breakdown of what to change across your project:1. Data Ingestion Layer (lib/telemetry/schemas.ts)Your current telemetry route validates absolute physical properties using rigid type checks. Because your solar panel voltage divider drops the raw panel output down to a scale legible by the ESP32's $3.3\text{V}$ Analog-to-Digital Converter (ADC) pins, the incoming values for watts will actually be an estimated proxy derived from voltage curves ($P_{\text{est}} \propto V_{\text{panel}}$).Open lib/telemetry/schemas.ts and ensure your Zod schema fields accommodate any baseline configuration changes or wider value distributions coming from your microcontroller's payload string:TypeScriptimport { z } from "zod";

export const TelemetryPayloadSchema = z.object({
  // Since watts is now a scaled calculation proxy estimated from your raw 
  // analog voltage divider circuit, ensure your validator configuration accepts 0
  watts: z.number().min(0),
  windSpeed: z.number().min(0),
  // panelAngle is now an internal step runtime duration counter tracked by the ESP32
  panelAngle: z.number().min(-90).max(90),
  batterySoc: z.number().min(0).max(100),
  timestamp: z.string().datetime(),
});

export type TelemetryPayload = z.infer<typeof TelemetryPayloadSchema>;
2. AI Anomaly Engine (lib/analysis-service.ts)Your background performance orchestration engine triggers an EFFICIENCY_DROP maintenance alert if actual historical harvest values deviate drastically from the predicted baseline output produced by your physical calculations engine (lib/physics-engine.ts).Because a software-only voltage divider circuit exhibits significantly higher data noise and structural reading fluctuations than an absolute shunt resistor monitor chip, you must increase your algorithm's error tolerance margin to prevent your dashboard from filing false alarm spam flags.Open lib/analysis-service.ts and scale down the sensitivity threshold:TypeScript// Inside your anomaly identification calculation logic:
// Original logic might have flagged errors at > 10% deviation.
// Switch to a wider padding (e.g., 25%) to handle analog voltage estimation noise.

const DEVIATION_TOLERANCE_THRESHOLD = 0.25; // 25% margin of error allowed

export function checkHarvestAnomaly(predictedYield: number, actualEstimatedYield: number): boolean {
  if (predictedYield <= 0) return false;
  
  const efficiencyRatio = actualEstimatedYield / predictedYield;
  
  // Flag an EFFICIENCY_DROP if the output plummets below your wider safety buffer
  return efficiencyRatio < (1 - DEVIATION_TOLERANCE_THRESHOLD);
}
3. Database Schema Documentation (prisma/schema.prisma)You don't need to drop database properties or execute destructive migrations that break your multi-model backend collections. Instead, adjust your internal tracking definitions inside prisma/schema.prisma to cleanly clarify how lastWatts and lastPanelAngle are interpreted under the broke-engine format:Code snippetmodel TelemetrySnapshot {
  id              String  @id @default(cuid())
  projectId       String  @unique
  project         Project @relation(fields: [projectId], references: [id], onDelete: Cascade)

  // NOTE: Scaled estimation value calculated from raw analog voltage dividers (Panel Pin)
  lastWatts       Float
  
  // NOTE: Time-calculated angle variable generated via motor step run durations on the ESP32
  lastPanelAngle  Float
  updatedAt       DateTime @updatedAt

  @@map("telemetry_snapshots")
}
4. Telemetry Simulator (lib/telemetry/mock-generator.ts)Your mock generator generates clean, instantaneous floating-point sine curves to test your bento grid layouts when local physical components aren't streaming active data.To make your test workspace align identically with the physical performance of your broke-engine hardware, rewrite your mock parameters in lib/telemetry/mock-generator.ts to simulate structural angles as discrete increments that match your linear actuator’s step runtime durations (e.g., changing by fixed blocks like $1.5^\circ$ per adjustment cycle).How This Simplifies Your Deployment:By containing your tracking strategy inside the core software loop of the microcontroller firmware, your Next.js full-stack platform handles data seamlessly. The ESP32 simply reads relative voltage shifts, increments its position counter, and passes the exact same JSON format over MQTT to populate your dark-themed "Terra" UI grids.