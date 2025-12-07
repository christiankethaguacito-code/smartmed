/**
 * SmartMed ESP32 Firmware - Enhanced Performance Edition
 * Optimized for reliability, low power consumption, and fast response
 * 
 * Hardware Requirements:
 * - ESP32 DevKit
 * - Servo Motor (SG90 or similar)
 * - Buzzer/Speaker
 * - IR Sensor (for hand detection)
 * - RTC Module (DS3231)
 * - Power Supply (5V 2A minimum)
 */

#include <WiFi.h>
#include <WebServer.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <ESP32Servo.h>
#include <RTClib.h>
#include <EEPROM.h>
#include <ArduinoJson.h>

// === Pin Definitions ===
#define SERVO_PIN 18
#define BUZZER_PIN 19
#define IR_SENSOR_PIN 21
#define LED_WIFI_PIN 2
#define LED_STATUS_PIN 4

// === Configuration ===
#define WIFI_SSID "SmartMed_WiFi"
#define WIFI_PASS "smartmed2024"
#define BLE_NAME "SmartMed_Device"
#define MAX_SCHEDULES 20
#define EEPROM_SIZE 512
#define SERVO_MIN_US 500
#define SERVO_MAX_US 2500

// === BLE UUIDs ===
#define SERVICE_UUID        "4fafc201-1fb5-459e-8fcc-c5c9c331914b"
#define CHARACTERISTIC_UUID "beb5483e-36e1-4688-b7f5-ea07361b26a8"

// === Global Objects ===
WebServer server(80);
BLEServer* bleServer = nullptr;
BLECharacteristic* bleCharacteristic = nullptr;
Servo dispenserServo;
RTC_DS3231 rtc;

// === State Management ===
enum DeviceState {
  STATE_IDLE = 0,
  STATE_ALARM_TRIGGERED = 1,
  STATE_WAITING_HAND = 2,
  STATE_DISPENSING = 3,
  STATE_PILL_DROPPED = 4,
  STATE_ERROR = 5
};

struct Schedule {
  uint8_t hour;
  uint8_t minute;
  uint8_t interval;
  uint8_t pillCount;
  bool enabled;
  char name[32];
  unsigned long lastDispensed;
};

// === Global Variables ===
DeviceState currentState = STATE_IDLE;
Schedule schedules[MAX_SCHEDULES];
uint8_t scheduleCount = 0;
uint8_t currentSlot = 0;
bool wifiConnected = false;
bool bleConnected = false;
unsigned long lastHeartbeat = 0;
unsigned long lastBatteryCheck = 0;
float batteryVoltage = 0.0;
uint8_t batteryLevel = 100;

// === Task Handles for RTOS ===
TaskHandle_t wifiTaskHandle = NULL;
TaskHandle_t scheduleTaskHandle = NULL;
TaskHandle_t heartbeatTaskHandle = NULL;

// === Forward Declarations ===
void setupWiFi();
void setupBLE();
void setupHardware();
void loadSchedulesFromEEPROM();
void saveSchedulesToEEPROM();
void checkSchedules();
void dispensemedication(uint8_t count);
void playAlarm();
bool detectHand();
void updateBatteryStatus();

// === WiFi Task (Core 0) ===
void wifiTask(void* parameter) {
  for(;;) {
    if (wifiConnected) {
      server.handleClient();
    }
    vTaskDelay(10 / portTICK_PERIOD_MS);
  }
}

// === Schedule Checker Task (Core 1) ===
void scheduleTask(void* parameter) {
  for(;;) {
    if (scheduleCount > 0) {
      checkSchedules();
    }
    vTaskDelay(30000 / portTICK_PERIOD_MS); // Check every 30 seconds
  }
}

// === Heartbeat Task ===
void heartbeatTask(void* parameter) {
  for(;;) {
    // Update battery every 5 minutes
    if (millis() - lastBatteryCheck > 300000) {
      updateBatteryStatus();
      lastBatteryCheck = millis();
    }
    
    // WiFi LED heartbeat
    digitalWrite(LED_WIFI_PIN, wifiConnected ? HIGH : (millis() % 1000 < 100));
    
    vTaskDelay(100 / portTICK_PERIOD_MS);
  }
}

// === Setup ===
void setup() {
  Serial.begin(115200);
  Serial.println("SmartMed ESP32 Initializing...");
  
  // Initialize EEPROM
  EEPROM.begin(EEPROM_SIZE);
  
  // Setup hardware
  setupHardware();
  
  // Initialize RTC
  if (!rtc.begin()) {
    Serial.println("RTC initialization failed!");
    currentState = STATE_ERROR;
  } else {
    Serial.println("RTC initialized");
    if (rtc.lostPower()) {
      Serial.println("RTC lost power, setting default time");
      rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));
    }
  }
  
  // Load schedules from EEPROM
  loadSchedulesFromEEPROM();
  
  // Setup WiFi and BLE
  setupWiFi();
  setupBLE();
  
  // Create RTOS tasks
  xTaskCreatePinnedToCore(
    wifiTask,
    "WiFi Task",
    4096,
    NULL,
    1,
    &wifiTaskHandle,
    0  // Core 0
  );
  
  xTaskCreatePinnedToCore(
    scheduleTask,
    "Schedule Task",
    4096,
    NULL,
    2,
    &scheduleTaskHandle,
    1  // Core 1
  );
  
  xTaskCreatePinnedToCore(
    heartbeatTask,
    "Heartbeat Task",
    2048,
    NULL,
    1,
    &heartbeatTaskHandle,
    0  // Core 0
  );
  
  Serial.println("SmartMed ESP32 Ready!");
  currentState = STATE_IDLE;
}

// === Main Loop ===
void loop() {
  // Handle state machine
  switch (currentState) {
    case STATE_IDLE:
      // Normal operation
      break;
      
    case STATE_ALARM_TRIGGERED:
      playAlarm();
      currentState = STATE_WAITING_HAND;
      break;
      
    case STATE_WAITING_HAND:
      if (detectHand()) {
        currentState = STATE_DISPENSING;
      }
      // Timeout after 2 minutes
      if (millis() - lastHeartbeat > 120000) {
        currentState = STATE_IDLE;
      }
      break;
      
    case STATE_DISPENSING:
      dispensemedication(1);
      currentState = STATE_PILL_DROPPED;
      break;
      
    case STATE_PILL_DROPPED:
      digitalWrite(LED_STATUS_PIN, HIGH);
      delay(2000);
      digitalWrite(LED_STATUS_PIN, LOW);
      currentState = STATE_IDLE;
      break;
      
    case STATE_ERROR:
      // Blink error LED
      digitalWrite(LED_STATUS_PIN, millis() % 500 < 250);
      break;
  }
  
  delay(100);
}

// === Hardware Setup ===
void setupHardware() {
  pinMode(LED_WIFI_PIN, OUTPUT);
  pinMode(LED_STATUS_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(IR_SENSOR_PIN, INPUT);
  
  // Initialize servo with ESP32Servo library
  ESP32PWM::allocateTimer(0);
  ESP32PWM::allocateTimer(1);
  ESP32PWM::allocateTimer(2);
  ESP32PWM::allocateTimer(3);
  
  dispenserServo.setPeriodHertz(50);
  dispenserServo.attach(SERVO_PIN, SERVO_MIN_US, SERVO_MAX_US);
  dispenserServo.write(0);  // Home position
  
  Serial.println("Hardware initialized");
}

// === WiFi Setup ===
void setupWiFi() {
  WiFi.mode(WIFI_AP_STA);
  WiFi.softAP(WIFI_SSID, WIFI_PASS);
  
  IPAddress IP = WiFi.softAPIP();
  Serial.print("AP IP address: ");
  Serial.println(IP);
  
  // Setup HTTP endpoints
  server.on("/api/status", HTTP_GET, handleGetStatus);
  server.on("/api/schedules", HTTP_GET, handleGetSchedules);
  server.on("/api/schedules", HTTP_POST, handleAddSchedule);
  server.on("/api/schedules", HTTP_DELETE, handleDeleteAllSchedules);
  server.on("/api/dispense", HTTP_POST, handleManualDispense);
  server.on("/api/test", HTTP_POST, handleTestDevice);
  server.on("/api/battery", HTTP_GET, handleGetBattery);
  server.on("/api/wifi/signal", HTTP_GET, handleGetSignal);
  
  server.enableCORS(true);
  server.begin();
  
  wifiConnected = true;
  Serial.println("WiFi AP started");
}

// === Continue in next part... ===
