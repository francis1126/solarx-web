import { vi, describe, it, expect, beforeEach } from "vitest";
import { telemetryBus } from "./mqtt";
import type { MqttClient } from "mqtt";

// Mock env
vi.mock("./env", () => ({
  env: {
    MQTT_BROKER_URL: "mqtts://mock-broker.cloud:8883",
    MQTT_USERNAME: "test_username",
    MQTT_PASSWORD: "test_password",
    MQTT_TOPIC_PREFIX: "solarx_test",
  },
}));

// Mock mqtt library
const mockPublish = vi.fn((topic, message, options, cb) => {
  if (cb) cb();
});
const mockEnd = vi.fn();
const mockConnect = vi.fn(() => {
  const client = {
    on: vi.fn((event, cb) => {
      if (event === "connect") {
        process.nextTick(() => cb());
      }
    }),
    publish: mockPublish,
    end: mockEnd,
  } as unknown as MqttClient;
  return client;
});

vi.mock("mqtt", () => ({
  connect: mockConnect,
}));

describe("TelemetryBus", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("ingestRaw", () => {
    it("should successfully parse and validate a valid telemetry payload", () => {
      const projectId = "project-123";
      const validPayload = {
        watts: 250.5,
        windSpeed: 4.2,
        panelAngle: 15.0,
        batterySoc: 85,
        timestamp: new Date().toISOString(),
      };

      const listener = vi.fn();
      const unsub = telemetryBus.onTelemetry(projectId, listener);

      const result = telemetryBus.ingestRaw(projectId, JSON.stringify(validPayload));
      expect(result).toBe(true);
      expect(listener).toHaveBeenCalledWith(expect.objectContaining({
        watts: 250.5,
        windSpeed: 4.2,
        panelAngle: 15.0,
        batterySoc: 85,
      }));

      unsub();
    });

    it("should fail validation and return false for a malformed payload", () => {
      const projectId = "project-123";
      const malformedPayload = {
        watts: "250.5", // Should be a number, but is string
        windSpeed: 4.2,
        panelAngle: 15.0,
        batterySoc: 85,
        timestamp: "invalid-date",
      };

      const result = telemetryBus.ingestRaw(projectId, JSON.stringify(malformedPayload));
      expect(result).toBe(false);
    });

    it("should fail validation and return false for invalid JSON string", () => {
      const projectId = "project-123";
      const result = telemetryBus.ingestRaw(projectId, "invalid-json");
      expect(result).toBe(false);
    });
  });

  describe("publish (server-side)", () => {
    it("should connect, publish with QoS 1, and end connection on successful server-side publish", async () => {
      const topic = "solarx_test/project/project-123/commands";
      const payload = JSON.stringify({ command: "STOW" });

      await expect(telemetryBus.publish(topic, payload)).resolves.toBeUndefined();

      expect(mockConnect).toHaveBeenCalledWith("mqtts://mock-broker.cloud:8883", expect.objectContaining({
        username: "test_username",
        password: "test_password",
        clientId: expect.stringMatching(/^solarx-server-/),
        connectTimeout: 5000,
        reconnectPeriod: 0,
      }));

      expect(mockPublish).toHaveBeenCalledWith(topic, payload, { qos: 1 }, expect.any(Function));
      expect(mockEnd).toHaveBeenCalled();
    });

    it("should reject if client emits an error before publishing", async () => {
      mockConnect.mockImplementationOnce(() => {
        const client = {
          on: vi.fn((event, cb) => {
            if (event === "error") {
              process.nextTick(() => cb(new Error("Connection error")));
            }
          }),
          publish: vi.fn(),
          end: mockEnd,
        } as unknown as MqttClient;
        return client;
      });

      const topic = "solarx_test/project/project-123/commands";
      const payload = JSON.stringify({ command: "STOW" });

      await expect(telemetryBus.publish(topic, payload)).rejects.toThrow("Connection error");
    });
  });
});
