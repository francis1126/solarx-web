# SolarX Hardware List

This document lists the hardware components selected for the SolarX active single-axis solar tracking system. These components will form the basis of the system blueprint and wiring diagrams.

## Component Specifications

| Category | Component Name | Qty | Technical Details / Role | Notes / Verification Required |
| :--- | :--- | :---: | :--- | :--- |
| **Control** | ESP32-S3 DevKitC-1 | 1 | Microcontroller running firmware. Manages Wi-Fi, BLE provisioning, MQTT telemetry, RTC time checks, and relay signals. | Dual-core Tensilica Xtensa 32-bit LX7, 2.4 GHz Wi-Fi, BLE 5.0. |
| **Power** | 12V-5V Buck Converter | 1 | Steps down 12V main power supply to 5V to power the ESP32 and relay board logic. | Ensure output current capacity is sufficient (at least 2A recommended for ESP32 spikes). |
| **Actuation** | 12V Linear Actuator | 1 | 150mm stroke length, 500N thrust. Drives the mechanical frame to tilt the solar panel. | Has built-in limit switches at endpoints. Position estimation is timed-run based, calibrated by fully retracting/extending. |
| **Control Interface** | 12V 16-Channel Relay Module | 1 | High-power relays to switch 12V to the linear actuator (forward/reverse direction control). | 16 channels is highly redundant (only 2-4 channels needed for H-bridge). |
| **Time & Storage** | DS3231 RTC Module | 1 | I2C real-time clock module. Provides precise offline time tracking for sun-angle calculations. | Spec list mentions "ds323q rtc" (likely DS3231Q/DS3231). |
| **Time & Storage** | Micro SD Storage Expansion Board | 1 | SPI micro SD module for local offline telemetry/error logging when connection is lost. | Formats logs in CSV/JSON format. |
| **Structural** | Solar Panel | 1 | 12V nominal solar panel (Voc ~18V-22V). Active solar power collector. | Monitored via a voltage divider (100kΩ / 15kΩ resistors) scaling 25V down to 3.3V. |
| **Mechanical** | Tubular Shaft | 2m | Central rotating pivot shaft (2 meters). | Metal composition (e.g., steel/aluminum) and diameter to be confirmed. |
| **Mechanical** | Bearings | 2 | Supports the tubular shaft to allow smooth low-friction rotation. | Inner diameter must match the tubular shaft outer diameter. |
| **Mechanical** | Mounting Brackets | 1 | Actuator mount to frame. | Fits the linear actuator clevis ends. |
| **Mechanical** | Mountings / Hardware | 1 | General structural brackets and fasteners for securing panel to shaft. | Core frame attachments. |

---

## Architectural & Wiring Observations

1. **Relay Actuation (H-Bridge Control)**
   - To drive a DC linear actuator forward and backward, an H-bridge configuration is required. This requires **2 SPDT relays** (or 4 SPST relays).
   - A **16-Channel Relay Module** is selected. While functional, it is oversized. The remaining 14 channels can be reserved for future expansion (e.g., switching secondary loads, additional panels, or auxiliary sensors) or kept as spares.
   
2. **Logic Level Translation (3.3V vs 5V/12V)**
   - The ESP32-S3 runs on **3.3V** logic.
   - Most 12V 16-channel relay boards require 5V or 12V trigger logic and draw more current than the ESP32 GPIO pins can safely source.
   - We must verify if the relay board has optocouplers that can trigger reliably at 3.3V, or if we need level shifters/transistors to drive the relay triggers.

3. **Power Rails**
   - **Power Source**: A 12V DC power adapter (e.g., a laptop charger or wall adapter rated for 12V and at least 3A-5A to handle actuator motor currents) will serve as the primary power source.
   - **12V DC Rail**: Powers the linear actuator (via relays) and the buck converter input.
   - **5V DC Rail**: Powers the ESP32 V5/VBUS pin and the relay logic VCC.
   - **3.3V DC Rail**: Handled by the ESP32 internal regulator to power the DS3231 RTC and Micro SD card module.

4. **Anemometer & Wind Fail-Safe Implementation**
   - **No Physical Anemometer**: A physical wind sensor is omitted from the hardware list.
   - **Operator/API Driven Stow**: The wind stow feature remains in the software/firmware specification. Windstorm warnings/emergency stow commands will be initiated by the operator via the web application's dashboard controls or automated via the Next.js server utilizing the OpenWeatherMap API wind metrics, sending a `STOW` command over MQTT to the ESP32.

5. **Micro SD Offline Storage & Sync**
   - **Auto-Sync to Server**: When Wi-Fi or MQTT connection is offline, the ESP32 logs time-stamped telemetry locally to the Micro SD card in a JSON or CSV format.
   - **Reconnection Upload**: Upon restoration of the Wi-Fi/MQTT connection, the ESP32 reads stored offline records and transmits them in a bulk-burst sequence (or throttled queue) over MQTT to the server, ensuring zero gaps in the historical telemetry database.


