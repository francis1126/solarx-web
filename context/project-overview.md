# SolarX

## Overview

SolarX is a web-based solar monitoring and active single-axis tracking system designed to maximize energy harvest and ensure hardware safety in extreme weather. Engineered for medium-scale arrays, it integrates an ESP32 microcontroller for real-time tracking with a secure Next.js dashboard. The system utilizes PostgreSQL and machine learning algorithms to perform predictive maintenance analysis, comparing expected yield against actual output.

## Goals

1. Maximize daily solar energy yield through automated, single-axis sun tracking via relay-controlled linear actuators.
2. Ensure structural safety with an automated, zero-latency "Stow Mode" that flattens panels when wind speeds exceed safe thresholds.
3. Provide a real-time, secure remote monitoring dashboard using an MQTT broker.
4. Implement predictive maintenance alerts by comparing actual power generation against expected yields derived from historical data and weather APIs.

## Core User Flow

1. User securely signs into the Next.js dashboard with their email and password (custom credential auth — no third-party service).
2. User views the live telemetry dashboard displaying current wattage, voltage, panel tilt angle, and local wind speed.
3. User reviews the "System Health" module, which uses AI analysis to flag significant deviations between expected and actual power output.
4. In the event of an unexpected storm, the user can manually trigger the "Emergency Stow" override to lock panels at 0 degrees.


## Features

### 1. Hardware Automation (ESP32)
Single-Axis Tracking: Incremental control of heavy-duty linear actuators via high-power relays to follow the sun's trajectory.

Fail-Safe Wind Override: Continuous anemometer polling that instantly triggers a flat stow position during high winds, operating entirely independent of Wi-Fi connectivity.

### 2. Telemetry and Data Infrastructure
Time-Series Logging: High-frequency data capture of power generation and system status stored in a robust database

Real-Time Dashboard: Low-latency visualization of current system metrics and sensor readings on a Next.js frontend.

### 3. AI Yield Analysis & Predictive Maintenance
Performance Benchmarking: Backend machine learning models analyze historical harvest data and external weather inputs to calculate expected energy generation.

Anomaly Detection: Automatic flagging of potential panel inefficiencies (e.g., dust accumulation, shading, or wiring faults) when actual yield drops significantly below the predicted baseline.

Historical Yield Reporting: Interactive time-range chart (24 h / 7 d / 30 d) on the Analysis page showing actual vs. expected power generation pulled directly from PostgreSQL, with summary statistics (Total kWh, Peak Watts, Avg Efficiency %) computed from the queried dataset.

### 4. System Security & Remote Control

Web Authentication: Secure user login via Next.js to restrict dashboard access and manual controls.

Hardware Authentication: Hardcoded, encrypted MQTT broker credentials to prevent unauthorized network users from sending malicious actuation commands to the physical relays.

Hardware Controls Dashboard Panel: A dedicated panel on the workspace dashboard giving operators one-click access to Emergency Stow (with confirmation), Tracking Mode toggle (AUTO ↔ MANUAL), Manual Panel Angle control (0–180° slider), and a Scheduled Stow Window — all routed through the existing MQTT command pipeline.


## Scope

### In Scope
Custom PCB/Perfboard design for ESP32 relay control, sensor integration, and secure MQTT communication.

Local MQTT broker setup and PostgreSQL database integration for telemetry storage.

Next.js frontend dashboard, web authentication, and AI predictive maintenance backend.


### Out of Scope
Physical roof mounting, structural steel welding, and high-voltage grid connections (handled by a professional installer).

Dual-axis (horizontal and vertical) sun tracking

Direct execution of machine learning models on the ESP32 microcontroller.



## Success Criteria

1. The ESP32 successfully and accurately triggers motor relays to adjust panel angles.

2. The hardware control system autonomously forces actuators to the 0-degree stow position within 3 seconds of detecting unsafe wind speeds.

3. The dashboard securely displays live sensor data and successfully transmits authorized manual override commands.

4. The backend analysis system accurately identifies simulated performance drops, triggering a predictive maintenance alert on the dashboard.

5. The historical yield chart correctly queries PostgreSQL for the selected time range and renders the actual vs. expected power series, with computed summary statistics displayed above the chart.

6. The hardware controls panel on the workspace dashboard allows an authenticated operator to trigger Emergency Stow (via confirmation dialog), toggle tracking mode, send a manual angle command, and configure a scheduled stow window — all commands routed through MQTT to the ESP32.