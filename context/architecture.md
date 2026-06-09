# Architecture Context

## Stack

| Layer            | Technology                                                          | Role                                                                                      |
| ---------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **Framework**    | Next.js 16 (App Router) + TypeScript                               | Full-stack web framework handling the UI dashboard and backend API routes.                 |
| **UI**           | Tailwind CSS + shadcn/ui                                          | Component library and styling for a clean, responsive data dashboard.                      |
| **Auth**         | NextAuth.js v5 (Auth.js) — Credentials + Google OAuth | Unified auth system. Passwords hashed with bcrypt (Credentials provider). Google sign-in via OAuth. Email verification enforced for credential sign-ups via Resend magic link. Sessions managed as database-backed JWT tokens via the Prisma Adapter. |
| **Database**     | PostgreSQL + Prisma ORM 6                                         | Consolidated storage for users, projects, configuration thresholds, maintenance alerts, and historical telemetry data. |
| **Messaging**    | MQTT (HiveMQ Cloud) — Isomorphic                                  | Dual-transport pub/sub. **Browser** subscribes via WSS `:8884/mqtt`. **Server Actions** publish via MQTTS `:8883` (short-lived, QoS 1, connect-publish-disconnect). |
| **Hardware**     | ESP32 (C/C++)                                                     | Microcontroller running RTOS/firmware to manage sensors, actuator relays, and fail-safe logic.  |

## System Boundaries

- `/app` — Owns the Next.js frontend pages, dashboard layouts, and React UI components.
- `/app/api` — Owns the serverless backend routes, including telemetry data ingestion endpoints and triggering the AI predictive maintenance analysis.
- `/actions` — Owns all Next.js Server Actions (settings, auth, alerts, AI analysis, data portability). All actions validate session via `auth()` and scope queries by `userId`.
- `/actions/settings.ts` — The canonical command pipeline. Publishes hardware commands to the MQTT `commands` channel: `STOW` (emergency stow), `SET_ANGLE` (manual angle override), and the full `SystemConfig` payload (threshold + schedule sync).
- `/components` — Owns all reusable React UI components. `components/ui/` is managed by the shadcn CLI and must not be hand-edited.
- `/components/workspace/hardware-controls-panel.tsx` — Operator-facing command surface on the main dashboard. Contains Emergency Stow (with confirmation dialog), Tracking Mode toggle, Manual Angle slider, and Scheduled Stow time inputs. All commands route through Server Actions in `/actions/settings.ts`.
- `/lib/mqtt.ts` — Owns the isomorphic `TelemetryBus`. In the browser it connects via WebSocket (WSS); in server actions it publishes via MQTTS (TCP/TLS). Never instantiated at module level — always initialised at runtime after credentials are fetched.
- `/lib/auth` — Owns `auth.ts` (NextAuth configure) and `password.ts` (bcryptjs hashing). Single source of truth for auth state on the server.
- `/actions/mqtt.ts` — Owns the `getMqttCredentials()` Server Action. Called once on dashboard mount by `TelemetryProvider` to securely deliver WSS URL + credentials to the browser without exposing them via `NEXT_PUBLIC_` env vars.
- `/firmware` — Owns the ESP32 C++ codebase, including sensor polling loops, hardware relay logic, and the autonomous wind fail-safe override.

## Storage Model

- **Database (PostgreSQL)**: Consolidated data store. Stores user accounts, project metadata, hardware configuration limits (e.g., wind speed thresholds), scheduled stow windows, historical logs of maintenance alerts, and historical telemetry data points (watts, wind speed, panel angle, battery SOC).
  - Telemetry parameters: `watts` is a scaled estimation value calculated from raw analog voltage dividers (Panel Pin); `panelAngle` is a time-calculated angle variable generated via motor step run durations on the ESP32.
- **Multi-Tenancy Model**: `User` (1) → `Project[]` (many). One user can own multiple solar array projects. All child models (`SystemConfig`, `TelemetrySnapshot`, `MaintenanceAlert`) are scoped to a specific `Project`. Every server action and API route enforces ownership by filtering with `project: { userId }`. The active project is propagated through the UI via a `projectId` URL search parameter.

## Isomorphic MQTT Execution Model

Because Next.js bundles and runs code in both browser and Node.js environments, `lib/mqtt.ts` must behave differently depending on execution context:

| Concern | Browser (Client) | Node.js (Server Action) |
| :--- | :--- | :--- |
| **Transport** | WSS `wss://host:8884/mqtt` | MQTTS `mqtts://host:8883` |
| **Connection lifetime** | Persistent — reconnects with exponential backoff | Short-lived — connect, publish QoS 1, disconnect |
| **Credential source** | Received from `getMqttCredentials()` Server Action | Read directly from `env.ts` server env |
| **Client ID** | Ephemeral random client ID generated on connection | Ephemeral random per publish call |
| **Subscribe** | Project-scoped topic prefix: `{scopedPrefix}/telemetry` + `status` | Never subscribes |
| **Publish** | Never publishes | `{PREFIX}/project/{projectId}/commands` |

> **Env Guard Rule**: `lib/env.ts` validates all variables at startup. To prevent a Next.js client bundle crash, the validation block is wrapped in `typeof window === "undefined"` so it only runs in Node.js.

## Auth and Access Model

- **Web Authentication**: Users can register and sign in with **email + password** (Credentials provider) or **Google OAuth**. For credential sign-ups, an email verification link (magic link, 1-hour TTL) is sent via Resend before dashboard access is granted. Google OAuth users are auto-verified. Passwords are hashed with `bcryptjs` (cost factor 10) and stored in PostgreSQL. Sessions are managed by NextAuth.js v5 using the `@auth/prisma-adapter` (database-backed).
- **Session Access**: Use NextAuth's `auth()` helper from `@/lib/auth/auth` as the single source of truth for reading session state on the server.
- **Session Expiry**: JWT sessions expire after 7 days. The user must sign in again after expiry.
- **Unverified Users**: Credential sign-up creates a `User` with `emailVerified: null`. The middleware (`proxy.ts`) and NextAuth `signIn` callback both block unverified users from accessing protected routes, redirecting them to `/verify-email`.
- **Hardware Authentication**: The ESP32 and the Next.js backend both authenticate with the local MQTT broker using hardcoded, encrypted credentials. The broker rejects any anonymous connections.
- **Access Control**: Only an authenticated user can execute the "Emergency Stow" command from the web dashboard. All server actions and API routes verify the session via `auth()` before executing any privileged operation.
- **MQTT Free-Tier ACL Limitation & Scoping Workaround**: Because all browser clients share the same global broker credentials (`MQTT_USERNAME`/`MQTT_PASSWORD`) due to HiveMQ Cloud free-tier constraints, a user could extract these credentials and manually subscribe/publish to other projects using wildcards (e.g. `#`). As a mitigation:
  1. The server restricts the browser topic prefix to a project-scoped path (`{PREFIX}/project/{projectId}`) dynamically returned by `getMqttCredentials(projectId)` after project tenancy verification.
  2. The browser uses short-lived, ephemeral client connections and rotating client IDs.
  3. Periodically rotating the broker password limits the window of exposure if a credential is leaked.
  4. If upgraded to a broker tier that supports Client ACLs/per-client credentials, credentials should be issued dynamically per-user/project at the broker level.

## Invariants

1. **Hardware Autonomy:** The ESP32 "Stow Mode" logic must run completely independent of the web application and Wi-Fi connectivity. It must rely strictly on local anemometer polling.
2. **One-Way Web Commands:** The Next.js dashboard can send manual override commands to the hardware, but it cannot override the local wind fail-safe. If the ESP32 detects high wind, it will ignore user commands to tilt the panels.
3. **Closed Network Protocol:** The MQTT broker must never expose unauthenticated access. HiveMQ Cloud enforces TLS on all connections; port 8883 (MQTTS) for server, port 8884 (WSS) for browser clients.
4. **Non-Blocking Telemetry:** The ESP32 main loop must not be blocked by MQTT publish attempts; hardware polling and relay control must take priority over data logging.
5. **Data Tenancy Isolation:** No server action or API route may query or mutate data without first verifying the active session's `userId` owns the target `projectId`. Cross-user data access must be structurally impossible at the query layer.
6. **No Credential Leakage:** MQTT broker credentials (`MQTT_USERNAME`, `MQTT_PASSWORD`, broker host) must never appear in client-side code, `NEXT_PUBLIC_` env vars, or browser network responses in plain text. They must only be transmitted via a Server Action (`getMqttCredentials`) after session verification.