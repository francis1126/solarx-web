# SolarX Deployment Guide

This document provides a step-by-step walkthrough to deploy the **SolarX** single-axis tracking and solar monitoring platform. The setup involves provisioning cloud services, configuring environment variables, deploying the Next.js web application, and flashing the ESP32 microcontroller firmware.

---

## Infrastructure Overview

SolarX operates as a distributed system with four key architectural layers:

```
┌────────────────────────────────────────────────────────┐
│                      Next.js App                       │
│                   (Hosted on Vercel)                   │
└───────────┬──────────────────────────────┬─────────────┘
            │ (Prisma ORM)                 │ (MQTTS Pub)
            ▼                              ▼
┌───────────────────────┐      ┌─────────────────────────┐
│  PostgreSQL Database  │      │      MQTT Broker        │
│   (Supabase / Neon)   │      │     (HiveMQ Cloud)      │
└───────────────────────┘      └───────────▲─────────────┘
                                           │ (MQTTS Pub/Sub)
                                           │
                               ┌───────────▼─────────────┐
                               │    ESP32 Controller     │
                               │  (PlatformIO Firmware)  │
                               └─────────────────────────┘
```

---

## Prerequisites & Cloud Accounts

Before starting, ensure you have active accounts on the following platforms:

1. **Vercel**: For serverless web application hosting.
2. **Supabase** or **Neon**: For a managed PostgreSQL database.
3. **HiveMQ Cloud**: For the MQTT messaging broker.
4. **OpenWeatherMap**: For weather forecasting API keys (required by the AI analysis engine).
5. **Resend**: For sending verification emails to credential-based user sign-ups.

---

## Phase 1: Database Provisioning

1. **Create a Database Instance:**
   - Log in to **Supabase** or **Neon**.
   - Create a new project/database.
   - Securely copy the database connection string. It will look like:
     `postgresql://<username>:<password>@<host>:<port>/<database>?sslmode=require`

2. **Push the Database Schema:**
   - On your local development machine, ensure your `.env` contains the `DATABASE_URL` pointing to your cloud instance.
   - Run the following command to sync the database schema and build tables/indices:
     ```bash
     npx prisma db push
     ```
   - Verify that the tables (`User`, `Project`, `SystemConfig`, `TelemetrySnapshot`, `MaintenanceAlert`) are successfully created in your database dashboard.

---

## Phase 2: MQTT Broker Setup

1. **Provision HiveMQ Cloud:**
   - Log in to **HiveMQ Cloud** and create a free broker cluster.
   - Create client credentials (a username and password) that the ESP32 and Server Actions will use to authenticate.
   - Copy the Cluster URL (e.g., `xxxxxx.hivemq.cloud`).

2. **Port Configuration:**
   - **Port `8883`**: Used by the Next.js backend Server Actions for secure MQTTS (connect, publish, disconnect).
   - **Port `8884`**: Used by browser clients (WebSockets Secure) for real-time dashboard telemetry updates.

---

## Phase 3: Web Application Deployment (Vercel)

### 1. Environment Variables Configuration
Set the following environment variables in your Vercel project settings:

| Variable Name | Type | Description / Sample Value |
| :--- | :--- | :--- |
| `DATABASE_URL` | Server-only | PostgreSQL connection string with TLS/SSL enabled |
| `SESSION_SECRET` | Server-only | Random 32+ character string for JWT signing |
| `MQTT_BROKER_URL` | Server-only | HiveMQ Cluster host (e.g., `xxxxxx.s1.eu.hivemq.cloud`) |
| `MQTT_USERNAME` | Server-only | Authorized MQTT broker username |
| `MQTT_PASSWORD` | Server-only | Authorized MQTT broker password |
| `MQTT_TOPIC_PREFIX` | Server-only | Prefix namespace (default: `solarx`) |
| `WEATHER_API_KEY` | Server-only | OpenWeatherMap API key (for cloud/temperature calculations) |
| `RESEND_API_KEY` | Server-only | Resend service API key (for mailer actions) |
| `NEXTAUTH_URL` | Server-only | Deployment base URL (e.g., `https://solarx-app.vercel.app`) |

> [!WARNING]
> Do **not** use the `NEXT_PUBLIC_` prefix for any sensitive environment variables (such as database credentials or MQTT secrets). SolarX uses a secure Server Action (`getMqttCredentials()`) to scope and deliver temporary websocket connections to the client without exposing credentials.

### 2. Deploy to Vercel
1. Connect your GitHub repository containing the `SolarX-web` project.
2. Ensure the Build Command is set to:
   ```bash
   npm run build
   ```
   *(This script automatically runs `prisma generate && next build` to compile client types and compile Next.js pages)*.
3. Deploy the application. Once finished, visit your `/sign-in` or `/sign-up` routes to verify the UI loads correctly.

---

## Phase 4: ESP32 Hardware Firmware Flashing

The firmware is located in the `firmware/` directory of the project.

### 1. Configure Hardware Credentials
Create or update your network and broker settings inside the firmware source code. Typically, update the configuration constants in your C++ header or `firmware/src/main.cpp`:

```cpp
// Wi-Fi Connection Settings
const char* WIFI_SSID = "Your_WiFi_SSID";
const char* WIFI_PASSWORD = "Your_WiFi_Password";

// HiveMQ Cloud Broker Settings
const char* MQTT_SERVER = "xxxxxx.s1.eu.hivemq.cloud";
const int MQTT_PORT = 8883; // Secure TCP port
const char* MQTT_USER = "your_mqtt_username";
const char* MQTT_PASSWORD = "your_mqtt_password";

// Project Specific Topic Namespaces
const char* PROJECT_ID = "your-project-id-from-database";
```

### 2. Compile and Upload
1. Open the `firmware/` folder in **VS Code** with the **PlatformIO** extension installed.
2. Select your environment configuration in `platformio.ini` (configured for ESP32/ESP32-S3 boards).
3. Connect the ESP32 DevKitC board to your workstation via USB.
4. Click **PlatformIO: Build** (✓) to compile the project.
5. Click **PlatformIO: Upload** (→) to flash the compiled binary to the microcontroller.
6. Open the **PlatformIO: Serial Monitor** (plug icon) at a baud rate of `115200` to verify:
   - Successful Wi-Fi connection and IP assignment.
   - Successful secure TLS handshake and connection to the HiveMQ Cloud broker.

---

## Phase 5: Staging Verification & Acceptance Tests

Ensure everything functions correctly by executing this verification sequence:

### Test 1: User Registration and Tenancy Check
1. Go to the deployed landing page, click **Sign Up**, and create an account.
2. Check your verification email (sent via Resend). If in a development environment, view the verification link printed directly to your Vercel function log console.
3. Complete the verification flow. Once redirected, create a default project to initialize your tenant environment.

### Test 2: Live Data Telemetry Stream
1. Mount the ESP32 or activate the **Mock Data Mode** toggle (located inside the User Profile Menu) to verify dashboard visuals.
2. Check that the Bento Grid panels (Wattage, Tilt Angle, Wind Speed, Battery SOC) update in real-time.
3. Confirm that the **Live Telemetry** line chart is plotting points on a rolling 60-point history.

### Test 3: Emergency Stow Manual Override
1. Click the **Emergency Stow** button on the bottom of the dashboard layout.
2. Confirm the destructive action inside the `<AlertDialog>` card.
3. Check the ESP32 serial logs (or the hardware outputs) to verify that a `STOW` command was successfully received on the MQTT topic, and that motor relays instantly triggered.

### Test 4: Autonomous Wind Stow Fail-Safe (Critical)
1. Blow air onto the anemometer (or short the pulse pins to simulate a high wind frequency) exceeding the threshold set in your `SystemConfig` (default: 12.5 m/s).
2. Confirm that the ESP32 immediately forces the relays to flatten the panel tilt angle to `0` degrees.
3. Attempt to override the angle using the manual slider on the web dashboard while high winds are active. The ESP32 must reject the manual angle command and prioritize local structure safety.
