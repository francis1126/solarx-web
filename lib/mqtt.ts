/**
 * MQTT client singleton for SolarX telemetry.
 *
 * In production: connects to the Eclipse Mosquitto broker.
 * In development: uses the mock data generator instead.
 *
 * This module is designed to be imported by the TelemetryProvider
 * (client-side) but the actual MQTT connection logic is stubbed
 * for now — real broker integration comes when hardware is ready.
 */

import type { TelemetryPayload } from "./telemetry/schemas";
import { TelemetryPayloadSchema } from "./telemetry/schemas";
import { env } from "./env";
import { getMqttConnectFn } from "./mqtt-connect";

// ─── Constants ────────────────────────────────────────────────────────────────

/** Max time (ms) to wait for the MQTT broker to accept the connection. */
const MQTT_CONNECT_TIMEOUT_MS = 5000;

/**
 * Hard deadline (ms) for the entire publish operation (connect + send).
 * If the broker is unreachable this prevents a silent hang.
 */
const MQTT_PUBLISH_TIMEOUT_MS = 6000;

// ─── Types ────────────────────────────────────────────────────────────────────

export type MqttStatus = "connected" | "disconnected" | "connecting";

type TelemetryListener = (data: TelemetryPayload) => void;
type StatusListener = (status: MqttStatus) => void;

/**
 * Lightweight event emitter for telemetry data.
 * Decouples the data source (mock or real MQTT) from consumers.
 */
class TelemetryBus {
  private telemetryListeners = new Map<string, Set<TelemetryListener>>();
  private statusListeners = new Set<StatusListener>();
  private _status: MqttStatus = "disconnected";

  get status(): MqttStatus {
    return this._status;
  }

  setStatus(status: MqttStatus): void {
    this._status = status;
    this.statusListeners.forEach((fn) => fn(status));
  }

  emitTelemetry(projectId: string, data: TelemetryPayload): void {
    this.telemetryListeners.get(projectId)?.forEach((fn) => fn(data));
  }

  onTelemetry(projectId: string, fn: TelemetryListener): () => void {
    if (!this.telemetryListeners.has(projectId)) {
      this.telemetryListeners.set(projectId, new Set());
    }
    const listeners = this.telemetryListeners.get(projectId)!;
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
      if (listeners.size === 0) {
        this.telemetryListeners.delete(projectId);
      }
    };
  }

  onStatus(fn: StatusListener): () => void {
    this.statusListeners.add(fn);
    return () => {
      this.statusListeners.delete(fn);
    };
  }

  /**
   * Validates a raw JSON string against the telemetry schema
   * and emits it if valid. Returns true on success, false on
   * validation failure.
   */
  ingestRaw(projectId: string, json: string): boolean {
    try {
      const parsed: unknown = JSON.parse(json);
      const result = TelemetryPayloadSchema.safeParse(parsed);
      if (result.success) {
        this.emitTelemetry(projectId, result.data);
        return true;
      }
      console.warn("[TelemetryBus] Invalid payload:", result.error);
      return false;
    } catch {
      console.warn("[TelemetryBus] Failed to parse JSON");
      return false;
    }
  }

  /**
   * Publishes a message to a specific topic.
   * On server-side, connects via MQTTS TLS, publishes, and disconnects.
   */
  async publish(topic: string, message: string): Promise<void> {
    // publish() is a server-side operation — it opens a TLS connection to the broker.
    // Guard against accidental calls from browser code (except in unit tests).
    const isCalledFromBrowser = typeof window !== "undefined" && process.env.NODE_ENV !== "test";
    if (isCalledFromBrowser) {
      console.warn("[TelemetryBus] publish should not be called from the browser.");
      return;
    }

    try {
      const mqttModule = await import("mqtt");
      const brokerUrl = env.MQTT_BROKER_URL;
      const cleanHost = brokerUrl.replace(/^(mqtts?|wss?):\/\//, "");
      const mqttsUrl = `mqtts://${cleanHost}`;

      const connectFn = getMqttConnectFn(mqttModule);

      return new Promise<void>((resolve, reject) => {
        const clientId = `solarx-server-${Math.random().toString(36).substring(2, 10)}`;

        const client = connectFn(mqttsUrl, {
          username: env.MQTT_USERNAME,
          password: env.MQTT_PASSWORD,
          clientId,
          connectTimeout: MQTT_CONNECT_TIMEOUT_MS,
          // Disable automatic reconnect — this is a short-lived publish connection,
          // not a persistent subscription.
          reconnectPeriod: 0,
        });

        let hasFinished = false;

        const cleanup = () => {
          if (!hasFinished) {
            hasFinished = true;
            clearTimeout(publishTimer);
            try {
              client.end();
            } catch (e) {
              console.error("[TelemetryBus] error ending client:", e);
            }
          }
        };

        client.on("connect", () => {
          client.publish(topic, message, { qos: 1 }, (err?: Error) => {
            if (err) {
              cleanup();
              reject(err);
            } else {
              cleanup();
              resolve();
            }
          });
        });

        client.on("error", (err: Error) => {
          cleanup();
          reject(err);
        });

        // Hard deadline — if neither "connect" nor "error" fires within this
        // window, the broker is likely unreachable and we abort.
        const publishTimer = setTimeout(() => {
          if (!hasFinished) {
            cleanup();
            reject(new Error("MQTT publish timeout"));
          }
        }, MQTT_PUBLISH_TIMEOUT_MS);
      });
    } catch (err) {
      console.error("[TelemetryBus] Failed to publish message:", err);
      throw err;
    }
  }
}

/** Singleton bus — shared across the app */
export const telemetryBus = new TelemetryBus();
