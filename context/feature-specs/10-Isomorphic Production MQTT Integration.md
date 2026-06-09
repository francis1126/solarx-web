read @AGENTS.md before you proceed 

# Feature 10: Isomorphic Production MQTT Integration Spec


This document details the best practices, architecture boundaries, and execution models for implementing the production-grade, isomorphic MQTT client connection in SolarX.

## Context & Objectives

Currently, the SolarX dashboard uses a stub `TelemetryBus` coupled with a mock telemetry data generator for development. To move to production, we must transition to a live, secure connection to the Eclipse Mosquitto or HiveMQ Cloud broker.
Because Next.js executes code in both browser and server environments (isomorphic/hybrid execution), our MQTT client must support:
1. **Client-Side (Browser)**: Real-time telemetry subscriptions via WebSockets over TLS/SSL (WSS) on port `8884`.
2. **Server-Side (Node.js)**: On-demand publishing of configuration and stow command payloads via TCP over TLS/SSL (MQTTS) on port `8883`.

---

## Technical Architecture

```mermaid
graph TD
    subgraph Browser Client
        TP[TelemetryProvider] -->|connects| TB[TelemetryBus Client]
        TB -->|subscribes telemetry/status| MQTT_WS[HiveMQ WebSocket Listener Port 8884]
    end
    
    subgraph Server Actions
        SA_Config[updateSystemConfig] -->|publishes command| TB_Server[TelemetryBus Server]
        SA_Stow[triggerEmergencyStow] -->|publishes command| TB_Server
        TB_Server -->|connect/publish/disconnect| MQTT_TCP[HiveMQ TLS Listener Port 8883]
    end
    
    subgraph MQTT Broker HiveMQ
        MQTT_WS
        MQTT_TCP
    end
```

---

## Best Practices & Decisions

### 1. Secure Credentials Retrieval
- **Constraint**: Do not expose sensitive credentials (username, password) or the broker host address via client-side environments (no `NEXT_PUBLIC_` prefix).
- **Solution**: Implement a secure Server Action `getMqttCredentials()`. The browser client queries this action when the dashboard mounts. The action verifies the user's active session, parses the base server environment variables, constructs the full secure WebSocket URL (`wss://...:8884/mqtt`), and returns them to the client.

### 2. Client-Side Session Stability
- **Constraint**: Use `clean: false` to ensure persistent session state at the broker, preventing message loss during brief reconnects. This requires a stable, unique client ID per project.
- **Solution**: The browser client generates a stable UUID upon its first load, caches it in `localStorage` scoped by the project ID (`solarx-client-${projectId}-${stableUUID}`), and reuses it for subsequent connections.

### 3. Serverless-Friendly Publishing
- **Constraint**: Serverless and Edge routing environments do not support long-running, persistent TCP sockets. Caching connections globally can cause resource leaks or timed-out executions.
- **Solution**: For server actions executing commands, we use a short-lived client connection. The server connects via TLS, publishes with Quality of Service (QoS) 1, awaits message delivery acknowledgment from the broker, and immediately disconnects.

### 4. Isolating Environments with Topic Prefixes
- **Constraint**: Multi-environment setups (development, staging, production) may share the same HiveMQ broker cluster. We must prevent cross-environment noise.
- **Solution**: Standardize on a configurable `MQTT_TOPIC_PREFIX` environment variable (validated by Zod, defaulting to `solarx`).

---

## Topic Hierarchy Specification

We enforce a strict, project-namespaced topic hierarchy:
- **Telemetry (Sub)**: `${PREFIX}/projects/${projectId}/telemetry`
  - Payload: validated against `TelemetryPayloadSchema` (watts, batterySoc, panelAngle, windSpeed, timestamp).
- **Commands (Pub)**: `${PREFIX}/projects/${projectId}/commands`
  - Payload: `{ command: "STOW" | "CONFIG", version: number, ... }`.
- **Status (Sub/LWT)**: `${PREFIX}/projects/${projectId}/status`
  - Used for Last Will and Testament to detect when physical hardware loses connectivity.

---

## Failure Modes & Reconnect Logic

1. **Broker Outage**:
   - The browser client uses `reconnectPeriod` starting at `1000` ms, compounding exponentially (up to a max limit of `10000` ms) to avoid overloading the broker.
   - The UI status indicator in the top navbar shows the loading spinner state (`connecting`) and toast notifications warn the user when the connection is temporarily lost.
2. **Malformed Telemetry Payloads**:
   - All incoming broker messages must pass through a Zod validation schema before emission.
   - Malformed payloads are safely caught and logged, preventing the application from crashing.
3. **Database Environment Guarding**:
   - `lib/env.ts` parses all server variables (such as `DATABASE_URL`). To prevent Next.js from throwing bundle errors during client compilation, module-level parsing is guarded by checking `typeof window === "undefined"`.
