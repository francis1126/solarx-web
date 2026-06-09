# Feature Spec 15: Consolidate Database Architecture (Drop InfluxDB)

## 1. Goal
Remove InfluxDB from the SolarX stack to reduce operational complexity and deployment costs. Migrate telemetry storage and historical yield querying entirely to PostgreSQL using Prisma, keeping MQTT solely for real-time dashboard subscriptions.

## 2. Design
- **Real-Time Data Flow**: The ESP32 continues to publish real-time telemetry to the MQTT broker. Browser clients subscribe to the MQTT broker via WebSockets to render live dashboard metrics.
- **Historical Data Flow (Ingestion)**: 
  - Since serverless Next.js functions cannot run persistent MQTT subscription loops to save incoming messages to PostgreSQL, the ESP32 will periodically send an HTTP POST request to a new Next.js API endpoint: `/api/projects/[projectId]/telemetry`.
  - Alternatively, if the ESP32 cannot easily make HTTP requests, a lightweight backend sync utility or local bridge can route telemetry to this endpoint. For this spec, the Next.js API endpoint `/api/projects/[projectId]/telemetry` will act as the single source of ingestion into PostgreSQL.
  - Upon receiving telemetry, the Next.js API endpoint validates the payload, inserts a record into the PostgreSQL `Telemetry` table, and publishes the payload to the MQTT broker so browser dashboards receive real-time updates without needing to poll.
- **Historical Queries**: Next.js Server Components query the PostgreSQL `Telemetry` table via Prisma to compute historical yield statistics (24h/7d/30d) and perform AI anomaly analysis.

## 3. Database Schema Changes (`prisma/schema.prisma`)
Add a new `Telemetry` model to the PostgreSQL schema:
```prisma
model Telemetry {
  id          String   @id @default(cuid())
  projectId   String
  project     Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  
  watts       Float
  windSpeed   Float
  panelAngle  Float
  batterySoc  Float
  timestamp   DateTime @default(now())

  @@index([projectId, timestamp])
  @@map("telemetry")
}
```
Update the `Project` model:
```prisma
model Project {
  // ... existing fields ...
  telemetry   Telemetry[]
}
```

## 4. Codebase Refactoring Plan

### Ingestion API Endpoint
- **Create** `app/api/projects/[projectId]/telemetry/route.ts`
  - Validates API key or user session (if applicable) or allows authenticated device requests.
  - Uses `TelemetryPayloadSchema` to validate the incoming JSON.
  - Inserts the telemetry record into PostgreSQL.
  - Publishes the telemetry message to the MQTT broker under the topic `{PREFIX}/project/{projectId}/telemetry` so the live dashboard UI is updated.

### Analysis Service (`lib/analysis-service.ts`)
- Remove all imports and usages of `@influxdata/influxdb-client`.
- Update `fetchTelemetryData` to retrieve the latest telemetry from the PostgreSQL `Telemetry` table (e.g. within the last 15 minutes) using `prisma.telemetry.aggregate` or `prisma.telemetry.findMany`.
- Update `getHistoricalYield` to query PostgreSQL instead of InfluxDB:
  - Aggregate points using Prisma grouping by time buckets (e.g., grouping by hours or days depending on the 24h/7d/30d selection) or query the raw points and bucket them dynamically in JavaScript.
  - Since Postgres is relational, standard Prisma queries can perform this or fallback to `$queryRaw` for time-series bucketing using SQL `date_trunc` functions.

### Account Settings Action (`actions/account.ts`)
- Remove InfluxDB deletion logic (the `api/v2/delete` fetch call).
- Since the `Telemetry` model has `@relation(onDelete: Cascade)` to the `Project` model, deleting a user account will cascade-delete all projects, which automatically cascade-deletes all associated `Telemetry` records in PostgreSQL. No manual cleanup loop is required.

### Environment Clean-Up
- Remove `INFLUXDB_URL`, `INFLUXDB_TOKEN`, `INFLUXDB_ORG`, and `INFLUXDB_BUCKET` from `lib/env.ts` and `.env` / `.env.local` files.
- Uninstall `@influxdata/influxdb-client` from `package.json`.

## 5. Verification Checklist
- [ ] Prisma migration completes successfully (`npx prisma db push`).
- [ ] Database contains the `Telemetry` table.
- [ ] Next.js dev server builds without compiler errors.
- [ ] Analysis Page `/workspace/analysis` queries historical telemetry from PostgreSQL and renders correctly (tested with both mock mode and Postgres telemetry).
- [ ] Account deletion completely purges all telemetry records in Postgres (verified via cascade).
- [ ] MQTT publish still pushes live updates to the browser dashboard via the `TelemetryProvider`.
