#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <BLEDevice.h>
#include <BLEUtils.h>
#include <BLEServer.h>
#include <ArduinoJson.h>
#include <Preferences.h>
#include <esp_task_wdt.h>

// ─── UUID Definitions ────────────────────────────────────────────────────────
#define SERVICE_UUID        "4fafc201-1fb5-459e-8fcc-c5c9c331914b"
#define CHARACTERISTIC_UUID "beb5483e-36e1-4688-b7f5-ea07361b26a8"

// ISRG Root X1 root certificate used by HiveMQ Cloud (Let's Encrypt CA)
const char* root_ca = \
"-----BEGIN CERTIFICATE-----\n" \
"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\n" \
"-----END CERTIFICATE-----\n";

// ─── Watchdog Config ──────────────────────────────────────────────────────────
#define WDT_TIMEOUT_SECONDS 8

// ─── Global State & Variables ─────────────────────────────────────────────────
Preferences preferences;
WiFiClientSecure secureClient;
PubSubClient mqttClient(secureClient);

char wifiSsid[64] = "";
char wifiPassword[64] = "";
char brokerUrl[128] = "";
char mqttUsername[32] = ""; // Serial Number
char mqttPassword[128] = ""; // Secure Token

bool isProvisioned = false;
bool bleProvisioningActive = false;
unsigned long lastTelemetryPublishMs = 0;
unsigned long lastWindPollMs = 0;

// Persistent URL parsing variables
String persistentHost = "";
int mqttPort = 8883;

// Non-blocking connection states
unsigned long lastWiFiRetryMs = 0;
bool wifiConnecting = false;
unsigned long lastMqttRetryMs = 0;

// Sensor thresholds
float stowWindSpeedThreshold = 12.5; // m/s
float lowBatteryThreshold = 20.0;    // %
bool isAutoTracking = true;

// Active state overrides
bool inStowMode = false;
float currentPanelAngle = 0.0; // Estimated angle (0-180)

// Pin definitions
const int ANEMOMETER_PIN = 34; // Analog or pulse input
const int BATTERY_PIN = 35;    // Voltage divider
const int MOTOR_EAST_RELAY = 25;
const int MOTOR_WEST_RELAY = 26;

// ─── Forward Declarations ───────────────────────────────────────────────────
void setupBLEProvisioning();
void loadCredentials();
void saveCredentials(const char* ssid, const char* pass, const char* broker, const char* user, const char* token);
void connectToNetwork();
void connectToMqtt();
void handleWindSafety();
void publishTelemetry();
void executeHoming();

// ─── BLE Callback Classes ────────────────────────────────────────────────────
class ProvisioningCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* pCharacteristic) {
    std::string value = pCharacteristic->getValue();
    if (value.length() > 0) {
      Serial.println("[BLE] Received provisioning payload");
      
      JsonDocument doc;
      DeserializationError error = deserializeJson(doc, value.c_str());

      if (error) {
        Serial.print("[BLE] JSON Deserialization failed: ");
        Serial.println(error.c_str());
        return;
      }

      const char* ssid = doc["ssid"];
      const char* password = doc["password"];
      const char* broker = doc["brokerUrl"];
      const char* username = doc["username"];
      const char* token = doc["mqttPassword"];

      if (ssid && broker && username && token) {
        Serial.println("[BLE] Credentials parsed successfully. Saving to NVS...");
        saveCredentials(ssid, password ? password : "", broker, username, token);
        
        Serial.println("[BLE] Restarting system in 2 seconds...");
        delay(2000);
        ESP.restart();
      } else {
        Serial.println("[BLE] Missing fields in payload!");
      }
    }
  }
};

// ─── Arduino Setup ───────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  Serial.println("\n[SolarX] Starting ESP32 S3 hardware tracker...");

  // Generate and print local unique serial number based on MAC address
  uint8_t mac[6];
  WiFi.macAddress(mac);
  char localSerial[32];
  snprintf(localSerial, sizeof(localSerial), "SN-ESP32-%02X%02X%02X", mac[3], mac[4], mac[5]);

  Serial.println("==================================================");
  Serial.println("  SolarX ESP32-S3 Hardware Tracker Boot");
  Serial.printf("  Device Serial Number: %s\n", localSerial);
  Serial.println("==================================================");

  // Initialize hardware watchdogs
  esp_task_wdt_init(WDT_TIMEOUT_SECONDS, true);
  esp_task_wdt_add(NULL);

  // Initialize Relay pins
  pinMode(MOTOR_EAST_RELAY, OUTPUT);
  pinMode(MOTOR_WEST_RELAY, OUTPUT);
  digitalWrite(MOTOR_EAST_RELAY, LOW);
  digitalWrite(MOTOR_WEST_RELAY, LOW);

  // Load configured network and MQTT tokens
  loadCredentials();

  if (!isProvisioned) {
    Serial.println("[SolarX] System not provisioned. Launching BLE Provisioning GATT Server.");
    setupBLEProvisioning();
  } else {
    Serial.printf("[SolarX] Provisioned. SSID: %s, Device Username: %s\n", wifiSsid, mqttUsername);
    connectToNetwork();
    
    // Configure NTP time sync for secure TLS certificate validation
    configTime(0, 0, "pool.ntp.org", "time.nist.gov");
    Serial.print("[Time] Waiting for NTP time sync...");
    time_t now = time(nullptr);
    int ntpAttempts = 0;
    while (now < 1000000000 && ntpAttempts < 20) {
      esp_task_wdt_reset();
      delay(500);
      Serial.print(".");
      now = time(nullptr);
      ntpAttempts++;
    }
    if (now > 1000000000) {
      Serial.println(" Time synchronized!");
    } else {
      Serial.println(" NTP sync failed!");
    }

    // Configure MQTTS SSL client with Root CA
    secureClient.setCACert(root_ca);
    
    // Parse broker host and port from URL
    String url = String(brokerUrl);
    String urlWithoutScheme = url;
    int schemeIndex = url.indexOf("://");
    if (schemeIndex != -1) {
      urlWithoutScheme = url.substring(schemeIndex + 3);
    }
    
    // Check for IPv6 bracketed host
    if (urlWithoutScheme.startsWith("[")) {
      int closingBracketIndex = urlWithoutScheme.indexOf(']');
      if (closingBracketIndex != -1) {
        persistentHost = urlWithoutScheme.substring(1, closingBracketIndex);
        String portPart = urlWithoutScheme.substring(closingBracketIndex + 1);
        if (portPart.startsWith(":")) {
          mqttPort = portPart.substring(1).toInt();
        } else {
          mqttPort = 8883;
        }
      } else {
        persistentHost = urlWithoutScheme;
        mqttPort = 8883;
      }
    } else {
      // Normal IPv4/domain host, port separation by last colon
      int lastColonIndex = urlWithoutScheme.lastIndexOf(':');
      if (lastColonIndex != -1) {
        persistentHost = urlWithoutScheme.substring(0, lastColonIndex);
        mqttPort = urlWithoutScheme.substring(lastColonIndex + 1).toInt();
      } else {
        persistentHost = urlWithoutScheme;
        mqttPort = 8883;
      }
    }
    
    mqttClient.setServer(persistentHost.c_str(), mqttPort);
  }
}

// ─── Main Program Loop ───────────────────────────────────────────────────────
void loop() {
  // Feed the hardware watchdog timer to prevent hard-reset
  esp_task_wdt_reset();

  if (bleProvisioningActive) {
    // BLE stack handles events asynchronously
    return;
  }

  // Ensure network and MQTT broker connectivity
  if (WiFi.status() != WL_CONNECTED) {
    connectToNetwork();
  }
  if (!mqttClient.connected()) {
    connectToMqtt();
  }

  mqttClient.loop();

  unsigned long currentMs = millis();

  // High-priority anemometer safety override (polls every 500ms)
  if (currentMs - lastWindPollMs >= 500) {
    lastWindPollMs = currentMs;
    handleWindSafety();
  }

  // Standard non-blocking telemetry publishing (every 2000ms)
  if (currentMs - lastTelemetryPublishMs >= 2000) {
    lastTelemetryPublishMs = currentMs;
    publishTelemetry();
  }
}

// ─── System Functions ────────────────────────────────────────────────────────

void setupBLEProvisioning() {
  bleProvisioningActive = true;
  
  uint8_t mac[6];
  WiFi.macAddress(mac);
  char bleName[32];
  snprintf(bleName, sizeof(bleName), "SolarX-Device-%02X%02X%02X", mac[3], mac[4], mac[5]);
  
  BLEDevice::init(bleName);
  
  BLEServer* pServer = BLEDevice::createServer();
  BLEService* pService = pServer->createService(SERVICE_UUID);
  
  BLECharacteristic* pCharacteristic = pService->createCharacteristic(
    CHARACTERISTIC_UUID,
    BLECharacteristic::PROPERTY_WRITE
  );

  pCharacteristic->setCallbacks(new ProvisioningCallbacks());
  pService->start();

  BLEAdvertising* pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(SERVICE_UUID);
  pAdvertising->setScanResponse(true);
  pAdvertising->setMinPreferred(0x06);  
  pAdvertising->setMinPreferred(0x12);
  BLEDevice::startAdvertising();
  
  Serial.printf("[BLE] GATT Server active. Advertising as '%s'...\n", bleName);
}

void loadCredentials() {
  preferences.begin("solarx", true); // Read-only
  isProvisioned = preferences.getBool("provisioned", false);
  
  if (isProvisioned) {
    preferences.getString("ssid", wifiSsid, sizeof(wifiSsid));
    preferences.getString("password", wifiPassword, sizeof(wifiPassword));
    preferences.getString("brokerUrl", brokerUrl, sizeof(brokerUrl));
    preferences.getString("username", mqttUsername, sizeof(mqttUsername));
    preferences.getString("token", mqttPassword, sizeof(mqttPassword));
  }
  preferences.end();
}

void saveCredentials(const char* ssid, const char* pass, const char* broker, const char* user, const char* token) {
  preferences.begin("solarx", false); // Read-Write
  preferences.putString("ssid", ssid);
  preferences.putString("password", pass);
  preferences.putString("brokerUrl", broker);
  preferences.putString("username", user);
  preferences.putString("token", token);
  preferences.putBool("provisioned", true);
  preferences.end();
}

void connectToNetwork() {
  if (WiFi.status() == WL_CONNECTED) {
    wifiConnecting = false;
    return;
  }
  
  unsigned long currentMs = millis();
  if (!wifiConnecting) {
    Serial.printf("\n[WiFi] Connecting to SSID: %s\n", wifiSsid);
    WiFi.begin(wifiSsid, wifiPassword);
    wifiConnecting = true;
    lastWiFiRetryMs = currentMs;
  } else {
    // If connection timeout (15s), retry WiFi.begin
    if (currentMs - lastWiFiRetryMs >= 15000) {
      Serial.println("\n[WiFi] Connection timeout. Retrying WiFi.begin...");
      WiFi.begin(wifiSsid, wifiPassword);
      lastWiFiRetryMs = currentMs;
    }
  }
}

void connectToMqtt() {
  if (WiFi.status() != WL_CONNECTED) return;
  if (mqttClient.connected()) return;

  unsigned long currentMs = millis();
  if (currentMs - lastMqttRetryMs >= 5000) { // Retry connection every 5 seconds
    lastMqttRetryMs = currentMs;
    Serial.print("[MQTT] Connecting to broker...");
    
    // Generate a random client ID
    String clientId = "solarx-esp32-" + String(mqttUsername);
    
    if (mqttClient.connect(clientId.c_str(), mqttUsername, mqttPassword)) {
      Serial.println(" Connected!");
    } else {
      Serial.print(" Failed, rc=");
      Serial.println(mqttClient.state());
    }
  }
}

void handleWindSafety() {
  // Read anemometer sensor (mocked here, simulating pulse calculations)
  int rawAdc = analogRead(ANEMOMETER_PIN);
  float windSpeed = (rawAdc / 4095.0) * 30.0; // Scaled to 0-30 m/s

  if (windSpeed > stowWindSpeedThreshold) {
    if (!inStowMode) {
      Serial.printf("[Safety] UNSAFE WIND DETECTED: %.1f m/s! Triggering emergency stow.\n", windSpeed);
      inStowMode = true;
      
      // Drive relay to return panel angle to 0 degrees
      digitalWrite(MOTOR_WEST_RELAY, HIGH);
      digitalWrite(MOTOR_EAST_RELAY, LOW);

      // Publish urgent status report to MQTT
      String statusTopic = "status/" + String(mqttUsername);
      String alertPayload = "{\"event\":\"WIND_HAZARD\",\"windSpeed\":" + String(windSpeed) + "}";
      mqttClient.publish(statusTopic.c_str(), alertPayload.c_str());
    }
  } else {
    // If wind speed settles and was in stow mode, stop the stow lock
    if (inStowMode && windSpeed < (stowWindSpeedThreshold - 2.0)) { // 2m/s hysteresis
      Serial.println("[Safety] Wind speeds returned to safe levels. Disengaging stow lock.");
      inStowMode = false;
      digitalWrite(MOTOR_WEST_RELAY, LOW);
    }
  }
}

void publishTelemetry() {
  if (!mqttClient.connected()) return;

  // Read analog voltage divider for panel voltage
  int panelAdc = analogRead(BATTERY_PIN);
  float panelVoltage = (panelAdc / 4095.0) * 22.0; // Scaled for 22V max divider
  float currentAmps = inStowMode ? 0.0 : 1.5;      // Mock current draw when active
  float estimatedWatts = panelVoltage * currentAmps;

  // Read wind speed
  int windAdc = analogRead(ANEMOMETER_PIN);
  float windSpeed = (windAdc / 4095.0) * 30.0;

  // Format JSON telemetry payload using static buffer to avoid heap fragmentation
  StaticJsonDocument<256> doc;
  doc["watts"] = round(estimatedWatts);
  doc["windSpeed"] = round(windSpeed * 10.0) / 10.0;
  doc["panelAngle"] = round(currentPanelAngle);
  doc["batterySoc"] = 85; // Hardcoded or read from battery monitor pin

  // Only include timestamp if the local clock is synced
  time_t now = time(nullptr);
  if (now > 1000000000) {
    doc["timestamp"] = now;
  }

  char buffer[256];
  serializeJson(doc, buffer);

  String topic = "telemetry/" + String(mqttUsername);
  Serial.printf("[Telemetry] Publishing to %s: %s\n", topic.c_str(), buffer);
  mqttClient.publish(topic.c_str(), buffer);

  // Simulate slowly tilting panel angle if tracking is auto and not stowed
  if (isAutoTracking && !inStowMode) {
    currentPanelAngle += 0.5;
    if (currentPanelAngle > 180) currentPanelAngle = 0;
  } else if (inStowMode) {
    currentPanelAngle = max(0.0f, currentPanelAngle - 5.0f); // Fast stow retract simulation
  }
}
