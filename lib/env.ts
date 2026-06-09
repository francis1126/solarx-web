import { z } from "zod";

/**
 * Environment variable schema validation using Zod.
 * This ensures that the application fails fast if critical configuration is missing.
 */
const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url().optional(),

  // Custom JWT Session Secret
  SESSION_SECRET: z.string().min(32),

  // MQTT Broker
  MQTT_BROKER_URL: z.string().min(1),
  MQTT_USERNAME: z.string().min(1),
  MQTT_PASSWORD: z.string().min(1),
  MQTT_TOPIC_PREFIX: z.string().min(1).regex(/^(?!.*[+#\/]).+$/).default("solarx"),

  // InfluxDB (Telemetry)
  INFLUXDB_URL: z.string().url().optional().or(z.literal("")),
  INFLUXDB_TOKEN: z.string().optional().or(z.literal("")),
  INFLUXDB_ORG: z.string().optional().or(z.literal("")),
  INFLUXDB_BUCKET: z.string().optional().or(z.literal("")),

  // External APIs
  WEATHER_API_KEY: z.string().optional().or(z.literal("")),

  // Environment
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

// Parse and validate the environment
let envData: z.infer<typeof envSchema>;

if (typeof window === "undefined") {
  const _env = envSchema.safeParse(process.env);

  if (!_env.success) {
    console.error("❌ Invalid environment variables:", _env.error.format());
    throw new Error("Invalid environment variables. Check your .env file.");
  }
  envData = _env.data;
} else {
  // Client-side fallback to avoid crash in browser compilation
  envData = {
    DATABASE_URL: "",
    SESSION_SECRET: "",
    MQTT_BROKER_URL: "",
    MQTT_USERNAME: "",
    MQTT_PASSWORD: "",
    MQTT_TOPIC_PREFIX: "solarx",
    NODE_ENV: "development",
  };
}

export const env = envData;
