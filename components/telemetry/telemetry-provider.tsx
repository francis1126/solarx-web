"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import type { TelemetryPayload, ChartDataPoint } from "@/lib/telemetry/schemas";
import type { MqttStatus } from "@/lib/mqtt";
import { telemetryBus } from "@/lib/mqtt";
import { getMqttCredentials } from "@/actions/mqtt";
import type { MqttClient } from "mqtt";
import { getMqttConnectFn } from "@/lib/mqtt-connect";

/* ── Chart history config ──────────────────────────────── */
const MAX_CHART_POINTS = 60; // ~2 minutes at 2s intervals

/* ── Context shape ─────────────────────────────────────── */
interface TelemetryContextValue {
  /** Latest telemetry reading (null until first data arrives) */
  data: TelemetryPayload | null;
  /** MQTT connection status */
  status: MqttStatus;
  /** Rolling chart data for the power-over-time graph */
  chartData: ChartDataPoint[];
  /** Whether mock data simulation is active */
  mockMode: boolean;
  /** Toggles the mock data simulation mode */
  toggleMockMode: () => void;
}

const TelemetryContext = createContext<TelemetryContextValue | null>(null);

/* ── Provider ──────────────────────────────────────────── */
interface TelemetryProviderProps {
  projectId: string;
  children: React.ReactNode;
}

export function TelemetryProvider({ projectId, children }: TelemetryProviderProps) {
  const [data, setData] = useState<TelemetryPayload | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [mockMode, setMockMode] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const cookies = document.cookie.split(";");
      for (const cookie of cookies) {
        const [name, value] = cookie.trim().split("=");
        if (name === "solarx-mock-mode") {
          return value === "true";
        }
      }
    }
    return false;
  });

  const toggleMockMode = useCallback(() => {
    setMockMode((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        document.cookie = `solarx-mock-mode=${next}; path=/; max-age=31536000`;
      }
      return next;
    });
  }, []);

  // Subscribe to the TelemetryBus status via useSyncExternalStore
  const status = useSyncExternalStore(
    useCallback((cb: () => void) => telemetryBus.onStatus(cb), []),
    () => telemetryBus.status,
    () => "disconnected" as MqttStatus
  );

  useEffect(() => {
    if (!projectId) {
      setData(null);
      setChartData([]);
      telemetryBus.setStatus("disconnected");
      return;
    }

    let active = true;
    let client: MqttClient | null = null;
    let currentBackoff = 1000;
    let subscribedTopics: string[] = [];

    if (mockMode) {
      telemetryBus.setStatus("connected");

      // Pre-fill rolling chart history (60 points) so the UI doesn't look empty when toggled
      const initialChartPoints: ChartDataPoint[] = [];
      const nowMs = Date.now();
      for (let i = MAX_CHART_POINTS - 1; i >= 0; i--) {
        const time = new Date(nowMs - i * 2000);
        const hour = time.getHours() + time.getMinutes() / 60;
        // Simple daylight curve (rising at 6am, peaking at 12pm, setting at 6pm)
        const sunFactor = Math.max(0, Math.sin((hour - 6) * Math.PI / 12));
        const expectedWatts = sunFactor * 400; // Peak output 400W
        const actualWatts = expectedWatts * (0.85 + Math.random() * 0.15); // 85-100% efficiency
        const timeStr = time.toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
        initialChartPoints.push({ time: timeStr, watts: Math.round(actualWatts) });
      }
      setChartData(initialChartPoints);

      const interval = setInterval(() => {
        if (!active) return;
        const time = new Date();
        const hour = time.getHours() + time.getMinutes() / 60;
        const sunFactor = Math.max(0, Math.sin((hour - 6) * Math.PI / 12));
        const expectedWatts = sunFactor * 400;
        const actualWatts = expectedWatts * (0.85 + Math.random() * 0.15);

        // Simulating wind speed: random walk around 5m/s
        const windSpeed = 3 + Math.random() * 4; // 3-7 m/s

        // Simulating panel angle: slowly track the sun (e.g. from 30 to 150 degrees)
        const panelAngle = 30 + sunFactor * 120; // 30 to 150

        // Simulating battery SOC: rises during day, discharges slowly
        const batterySoc = sunFactor > 0
          ? Math.min(100, 60 + sunFactor * 40)
          : Math.max(10, 60 - (time.getMinutes() % 60) * 0.5);

        const payload: TelemetryPayload = {
          watts: Math.round(actualWatts),
          windSpeed: parseFloat(windSpeed.toFixed(1)),
          panelAngle: Math.round(panelAngle),
          batterySoc: Math.round(batterySoc),
          timestamp: time.toISOString(),
        };

        setData(payload);

        const timeStr = time.toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
        setChartData((prev) => {
          const next = [...prev, { time: timeStr, watts: payload.watts }];
          return next.length > MAX_CHART_POINTS ? next.slice(-MAX_CHART_POINTS) : next;
        });
      }, 2000);

      return () => {
        active = false;
        clearInterval(interval);
        setData(null);
        setChartData([]);
        telemetryBus.setStatus("disconnected");
      };
    }

    async function initMqtt() {
      try {
        const res = await getMqttCredentials(projectId);
        if (!active) return;

        if (!res.success) {
          console.error("Failed to fetch MQTT credentials:", res.error);
          telemetryBus.setStatus("disconnected");
          return;
        }

        const { url, username, password, prefix } = res.data;

        // Generate ephemeral client ID per connection (UI-safe ephemeral subscription)
        const uuid = typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : Math.random().toString(36).substring(2, 15);
        const clientId = `solarx-client-${projectId}-${uuid}`;

        const mqttModule = await import("mqtt");
        if (!active) return;

        const connectFn = getMqttConnectFn(mqttModule);

        telemetryBus.setStatus("connecting");

        // Reconnect backoff config: starts at 1000ms, compounds exponentially, caps at 10000ms.
        const conn = connectFn(url, {
          username,
          password,
          clientId,
          clean: true, // Ephemeral subscription
          connectTimeout: 5000,
          reconnectPeriod: 1000, // Will be updated dynamically on reconnect events
        });
        client = conn;

        conn.on("reconnect", () => {
          if (!active) return;
          telemetryBus.setStatus("connecting");
          // Compound exponentially, cap at 10000ms
          conn.options.reconnectPeriod = currentBackoff;
          currentBackoff = Math.min(currentBackoff * 2, 10000);
        });

        conn.on("connect", () => {
          if (!active) return;
          telemetryBus.setStatus("connected");
          currentBackoff = 1000; // Reset backoff on success

          // Subscribe to telemetry and status topics using scoped prefix or returned fields
          const telemetryTopic = res.data.telemetryTopic || `${prefix}/telemetry`;
          const statusTopic = res.data.statusTopic || `${prefix}/status`;
          subscribedTopics = [telemetryTopic, statusTopic];

          conn.subscribe(subscribedTopics, { qos: 1 }, (err: Error | null) => {
            if (err) {
              console.error("MQTT subscription failed:", err);
            } else {
              console.log(`MQTT subscribed to ${telemetryTopic} and ${statusTopic}`);
            }
          });
        });

        conn.on("message", (topic: string, messageBuffer: Buffer) => {
          if (!active) return;
          const messageStr = messageBuffer.toString();
          const telemetryTopic = res.data.telemetryTopic || `${prefix}/telemetry`;
          const statusTopic = res.data.statusTopic || `${prefix}/status`;

          if (topic === telemetryTopic) {
            telemetryBus.ingestRaw(projectId, messageStr);
          } else if (topic === statusTopic) {
            console.log(`Received status message on ${topic}:`, messageStr);
          }
        });

        conn.on("close", () => {
          if (!active) return;
          telemetryBus.setStatus("disconnected");
        });

        conn.on("offline", () => {
          if (!active) return;
          telemetryBus.setStatus("disconnected");
        });

        conn.on("error", (err: Error) => {
          console.error("MQTT Client Error:", err);
        });

      } catch (err) {
        console.error("Failed to initialize MQTT:", err);
        if (active) {
          telemetryBus.setStatus("disconnected");
        }
      }
    }

    initMqtt();

    // Listen for telemetry data from the bus for the specific project
    const unsubTelemetry = telemetryBus.onTelemetry(projectId, (payload) => {
      setData(payload);

      // Append to chart history
      const time = new Date(payload.timestamp).toLocaleTimeString("en-US", {
        hour12: false,
        minute: "2-digit",
        second: "2-digit",
      });
      setChartData((prev) => {
        const next = [...prev, { time, watts: payload.watts }];
        return next.length > MAX_CHART_POINTS ? next.slice(-MAX_CHART_POINTS) : next;
      });
    });

    return () => {
      active = false;
      unsubTelemetry();
      if (client) {
        try {
          if (subscribedTopics.length > 0) {
            const topicsToUnsub = [...subscribedTopics];
            const currentClient = client;
            currentClient.unsubscribe(topicsToUnsub, (err?: Error) => {
              if (err) {
                console.error("Error unsubscribing on unmount:", err);
              } else {
                console.log("MQTT unsubscribed from topics:", topicsToUnsub);
              }
              try {
                currentClient.end();
              } catch (e) {
                console.error("Error ending client in unsubscribe callback:", e);
              }
            });
          } else {
            client.end();
          }
        } catch (e) {
          console.error("Error ending client on unmount:", e);
        }
      }
      telemetryBus.setStatus("disconnected");
    };
  }, [projectId, mockMode]);

  return (
    <TelemetryContext.Provider value={{ data, status, chartData, mockMode, toggleMockMode }}>
      {children}
    </TelemetryContext.Provider>
  );
}

/* ── Hook ──────────────────────────────────────────────── */
export function useTelemetry(): TelemetryContextValue {
  const ctx = useContext(TelemetryContext);
  if (!ctx) {
    throw new Error("useTelemetry must be used within a <TelemetryProvider>");
  }
  return ctx;
}
