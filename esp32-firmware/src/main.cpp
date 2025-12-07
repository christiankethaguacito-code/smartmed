#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <ESP32Servo.h>
#include <Preferences.h>
#include <ArduinoJson.h>
#include "config.h"
#include "dispensing.h"
#include "communication.h"
#include "battery.h"

// Global objects
Servo pillServo;
Preferences preferences;
WebServer server(80);
BLEServer* pServer = nullptr;
BLECharacteristic* pCharacteristic = nullptr;

// Device state
DispenserState deviceState = IDLE;
unsigned long lastAlarmTime = 0;
bool alarmActive = false;
int currentSlot = 0; // Current position in rotating disk (0-5 for 6 slots)

void setup() {
  Serial.begin(115200);
  Serial.println("SmartMed Dispenser Starting...");
  
  // Initialize preferences
  preferences.begin("smartmed", false);
  
  // Initialize hardware pins
  initializePins();
  
  // Initialize servo
  pillServo.attach(SERVO_PIN);
  pillServo.write(HOME_POSITION);
  
  // Initialize battery monitoring
  initBattery();
  
  // Initialize WiFi AP mode for direct connection
  initWiFiAP();
  
  // Initialize HTTP server
  initHTTPServer();
  
  // Initialize BLE
  initBLE();
  
  // Load schedules from memory
  loadSchedules();
  
  Serial.println("SmartMed Dispenser Ready!");
  printDeviceInfo();
}

void loop() {
  static unsigned long lastCheck = 0;
  unsigned long currentTime = millis();
  
  // Handle HTTP clients
  server.handleClient();
  
  // Check battery level periodically (every 5 minutes)
  if (currentTime - lastCheck > 300000) {
    checkBatteryLevel();
    lastCheck = currentTime;
  }
  
  // Check if it's time to dispense medication
  checkMedicationSchedule();
  
  // Handle dispensing state machine
  handleDispensingStateMachine();
  
  // Update alarm if active
  if (alarmActive) {
    handleAlarm();
  }
  
  // Power saving - enter light sleep when idle
  if (deviceState == IDLE && !alarmActive) {
    delay(100); // Small delay to reduce CPU usage
  } else {
    delay(10); // Faster response when active
  }
}

void initializePins() {
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(IR_SENSOR_PIN, INPUT);
  pinMode(PILL_DETECT_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BATTERY_PIN, INPUT);
  
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(LED_PIN, LOW);
  
  Serial.println("Pins initialized");
}

void initWiFiAP() {
  WiFi.mode(WIFI_AP);
  WiFi.softAP(AP_SSID, AP_PASSWORD);
  
  IPAddress IP = WiFi.softAPIP();
  Serial.print("AP IP address: ");
  Serial.println(IP);
  Serial.println("SSID: " + String(AP_SSID));
}

void printDeviceInfo() {
  Serial.println("\n=== Device Information ===");
  Serial.println("Device: SmartMed Dispenser");
  Serial.println("WiFi AP: " + String(AP_SSID));
  Serial.println("IP: " + WiFi.softAPIP().toString());
  Serial.println("BLE Name: " + String(BLE_DEVICE_NAME));
  Serial.print("Battery: ");
  Serial.print(getBatteryPercentage());
  Serial.println("%");
  Serial.println("========================\n");
}
