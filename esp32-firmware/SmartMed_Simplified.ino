/**
 * SmartMed ESP32 Firmware - SIMPLIFIED VERSION
 * No sensors required - Time-based with app confirmation
 * 
 * Hardware Requirements:
 * - ESP32 DevKit
 * - Servo Motor (SG90) on GPIO 18
 * - Passive Buzzer on GPIO 19
 * - Power Supply (USB or Battery)
 * 
 * Upload Settings in Arduino IDE:
 * - Board: "ESP32 Dev Module"
 * - Upload Speed: 921600
 * - Flash Frequency: 80MHz
 * - Port: (Select your COM port)
 */

#include <WiFi.h>
#include <WebServer.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <ESP32Servo.h>
#include <Preferences.h>
#include <ArduinoJson.h>

// ========================================
// PIN DEFINITIONS
// ========================================
#define SERVO_PIN 18          // Servo signal wire
#define BUZZER_PIN 19         // Buzzer positive
#define LED_PIN 2             // Built-in LED
#define BATTERY_PIN 34        // Battery voltage (optional)

// ========================================
// SERVO CONFIGURATION
// ========================================
#define HOME_POSITION 0       // Home position
#define DISPENSE_POSITION 60  // Angle per slot (60° for 6 slots)
#define SLOTS_COUNT 6         // Number of pill slots

// ========================================
// WIFI CONFIGURATION
// ========================================
#define AP_SSID "SmartMed_Device"
#define AP_PASSWORD "smartmed123"

// ========================================
// BLE CONFIGURATION
// ========================================
#define BLE_DEVICE_NAME "SmartMed"
#define SERVICE_UUID        "0000ffe0-0000-1000-8000-00805f9b34fb"
#define CHARACTERISTIC_UUID "0000ffe1-0000-1000-8000-00805f9b34fb"

// ========================================
// TIMING CONFIGURATION
// ========================================
#define ALARM_INTERVAL 1000       // Beep interval (ms)
#define ALARM_DURATION 30000      // Auto-dispense timeout (ms)
#define SERVO_MOVE_DELAY 1000     // Servo movement delay (ms)

// ========================================
// BATTERY CONFIGURATION
// ========================================
#define BATTERY_LOW_THRESHOLD 20  // Low battery %
#define BATTERY_CRITICAL 10       // Critical battery %
#define MAX_SCHEDULES 10          // Maximum schedules

// ========================================
// DEVICE STATES
// ========================================
enum DispenserState {
  IDLE,
  ALARM_RINGING,
  DISPENSING,
  DISPENSED,
  ERROR_STATE
};

// ========================================
// SCHEDULE STRUCTURE
// ========================================
struct MedicationSchedule {
  bool enabled;
  int hour;
  int minute;
  int intervalHours;
  char name[32];
  unsigned long lastDispensed;
};

// ========================================
// GLOBAL OBJECTS
// ========================================
Servo pillServo;
Preferences preferences;
WebServer server(80);
BLEServer* pServer = nullptr;
BLECharacteristic* pCharacteristic = nullptr;

// ========================================
// GLOBAL VARIABLES
// ========================================
DispenserState deviceState = IDLE;
bool alarmActive = false;
int currentSlot = 0;
MedicationSchedule schedules[MAX_SCHEDULES];
int scheduleCount = 0;
float lastBatteryVoltage = 0;
int lastBatteryPercentage = 100;
bool deviceConnected = false;

// ========================================
// FUNCTION DECLARATIONS
// ========================================
void handleSerialCommand(String command);
void checkMedicationSchedule();
void handleDispensingStateMachine();
void handleAlarm();
void dispensePill();
void rotateToNextSlot();
void triggerManualDispense();
void loadSchedules();
void saveSchedules();
void initBattery();
float getBatteryVoltage();
int getBatteryPercentage();
void checkBatteryLevel();
void initHTTPServer();
void initBLE();

// ========================================
// BLE CALLBACKS
// ========================================
class MyServerCallbacks: public BLEServerCallbacks {
    void onConnect(BLEServer* pServer) {
      deviceConnected = true;
      Serial.println("BLE Client Connected");
    }

    void onDisconnect(BLEServer* pServer) {
      deviceConnected = false;
      Serial.println("BLE Client Disconnected");
      BLEDevice::startAdvertising();
    }
};

class MyCallbacks: public BLECharacteristicCallbacks {
    void onWrite(BLECharacteristic *pCharacteristic) {
      std::string value = pCharacteristic->getValue();
      if (value.length() > 0) {
        Serial.println("BLE Received: " + String(value.c_str()));
        // Handle BLE commands here
      }
    }
};

// ========================================
// SETUP
// ========================================
void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n\n=================================");
  Serial.println("SmartMed Dispenser Starting...");
  Serial.println("Simplified Version (No Sensors)");
  Serial.println("=================================\n");
  
  // Initialize preferences
  preferences.begin("smartmed", false);
  
  // Initialize pins
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BATTERY_PIN, INPUT);
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(LED_PIN, LOW);
  Serial.println("✓ Pins initialized");
  
  // Initialize servo
  pillServo.attach(SERVO_PIN);
  pillServo.write(HOME_POSITION);
  Serial.println("✓ Servo initialized at home position");
  
  // Initialize battery monitoring
  initBattery();
  
  // Initialize WiFi AP
  WiFi.mode(WIFI_AP);
  WiFi.softAP(AP_SSID, AP_PASSWORD);
  IPAddress IP = WiFi.softAPIP();
  Serial.println("✓ WiFi AP started");
  Serial.println("  SSID: " + String(AP_SSID));
  Serial.println("  IP: " + IP.toString());
  
  // Initialize HTTP server
  initHTTPServer();
  server.begin();
  Serial.println("✓ HTTP server started");
  
  // Initialize BLE
  initBLE();
  Serial.println("✓ BLE initialized");
  
  // Load schedules
  loadSchedules();
  
  Serial.println("\n=================================");
  Serial.println("SmartMed Dispenser Ready!");
  Serial.println("=================================");
  Serial.println("\nType 'HELP' for commands\n");
}

// ========================================
// MAIN LOOP
// ========================================
void loop() {
  static unsigned long lastCheck = 0;
  unsigned long currentTime = millis();
  
  // Handle HTTP requests
  server.handleClient();
  
  // Handle Serial commands
  if (Serial.available()) {
    String command = Serial.readStringUntil('\n');
    command.trim();
    handleSerialCommand(command);
  }
  
  // Check battery (every 5 minutes)
  if (currentTime - lastCheck > 300000) {
    checkBatteryLevel();
    lastCheck = currentTime;
  }
  
  // Check medication schedule
  checkMedicationSchedule();
  
  // Handle state machine
  handleDispensingStateMachine();
  
  // Handle alarm
  if (alarmActive) {
    handleAlarm();
  }
  
  // Power saving
  delay(deviceState == IDLE && !alarmActive ? 100 : 10);
}

// ========================================
// SERIAL COMMAND HANDLER
// ========================================
void handleSerialCommand(String command) {
  command.toUpperCase();
  
  if (command == "TEST_SERVO") {
    Serial.println("\n--- Testing Servo ---");
    for (int i = 0; i < SLOTS_COUNT; i++) {
      int angle = i * DISPENSE_POSITION;
      Serial.println("Slot " + String(i) + " → " + String(angle) + "°");
      pillServo.write(angle);
      delay(1000);
    }
    pillServo.write(HOME_POSITION);
    Serial.println("✓ Servo test complete\n");
  }
  else if (command == "TEST_BUZZER") {
    Serial.println("\n--- Testing Buzzer ---");
    for (int i = 0; i < 3; i++) {
      digitalWrite(BUZZER_PIN, HIGH);
      Serial.println("Beep " + String(i + 1));
      delay(500);
      digitalWrite(BUZZER_PIN, LOW);
      delay(500);
    }
    Serial.println("✓ Buzzer test complete\n");
  }
  else if (command == "TEST_BATTERY") {
    Serial.println("\n--- Battery Status ---");
    Serial.println("Voltage: " + String(getBatteryVoltage(), 2) + "V");
    Serial.println("Level: " + String(getBatteryPercentage()) + "%");
    Serial.println("Status: " + String(getBatteryPercentage() > 80 ? "Good" : 
                   getBatteryPercentage() > 20 ? "Fair" : "Low") + "\n");
  }
  else if (command == "STATUS") {
    Serial.println("\n=== Device Information ===");
    Serial.println("Device: SmartMed Dispenser");
    Serial.println("WiFi SSID: " + String(AP_SSID));
    Serial.println("WiFi IP: " + WiFi.softAPIP().toString());
    Serial.println("BLE Name: " + String(BLE_DEVICE_NAME));
    Serial.println("Battery: " + String(getBatteryPercentage()) + "%");
    Serial.println("Schedules: " + String(scheduleCount) + "/" + String(MAX_SCHEDULES));
    Serial.println("State: " + String(deviceState == IDLE ? "IDLE" : 
                   deviceState == ALARM_RINGING ? "ALARM" : 
                   deviceState == DISPENSING ? "DISPENSING" : "OTHER"));
    Serial.println("========================\n");
  }
  else if (command == "DISPENSE") {
    Serial.println("Manual dispense triggered");
    triggerManualDispense();
  }
  else if (command == "HELP") {
    Serial.println("\n=== SmartMed Commands ===");
    Serial.println("TEST_SERVO   - Test servo motor");
    Serial.println("TEST_BUZZER  - Test buzzer");
    Serial.println("TEST_BATTERY - Battery status");
    Serial.println("STATUS       - Device info");
    Serial.println("DISPENSE     - Manual dispense");
    Serial.println("HELP         - Show commands");
    Serial.println("========================\n");
  }
  else if (command.length() > 0) {
    Serial.println("Unknown: " + command + " (Type HELP)");
  }
}

// ========================================
// STATE MACHINE
// ========================================
void handleDispensingStateMachine() {
  static unsigned long stateStartTime = 0;
  
  switch (deviceState) {
    case IDLE:
      break;
      
    case ALARM_RINGING:
      digitalWrite(LED_PIN, HIGH);
      if (stateStartTime == 0) stateStartTime = millis();
      
      if (millis() - stateStartTime > ALARM_DURATION) {
        Serial.println("Auto-dispensing (timeout)");
        deviceState = DISPENSING;
        stateStartTime = 0;
      }
      break;
      
    case DISPENSING:
      dispensePill();
      deviceState = DISPENSED;
      stateStartTime = millis();
      Serial.println("✓ Pill dispensed!");
      break;
      
    case DISPENSED:
      if (millis() - stateStartTime > 5000) {
        alarmActive = false;
        digitalWrite(BUZZER_PIN, LOW);
        digitalWrite(LED_PIN, LOW);
        deviceState = IDLE;
        Serial.println("Cycle complete");
      }
      break;
      
    case ERROR_STATE:
      if (millis() - stateStartTime > 10000) {
        deviceState = IDLE;
        alarmActive = false;
        digitalWrite(BUZZER_PIN, LOW);
        digitalWrite(LED_PIN, LOW);
      }
      break;
  }
}

// ========================================
// ALARM HANDLER
// ========================================
void handleAlarm() {
  static unsigned long lastBeep = 0;
  static bool beepState = false;
  
  if (millis() - lastBeep > ALARM_INTERVAL) {
    beepState = !beepState;
    digitalWrite(BUZZER_PIN, beepState ? HIGH : LOW);
    lastBeep = millis();
  }
}

// ========================================
// DISPENSING FUNCTIONS
// ========================================
void dispensePill() {
  rotateToNextSlot();
  delay(SERVO_MOVE_DELAY);
}

void rotateToNextSlot() {
  currentSlot = (currentSlot + 1) % SLOTS_COUNT;
  int targetAngle = currentSlot * DISPENSE_POSITION;
  Serial.println("Rotating to slot " + String(currentSlot) + " (" + String(targetAngle) + "°)");
  pillServo.write(targetAngle);
}

void triggerManualDispense() {
  if (deviceState == ALARM_RINGING || deviceState == IDLE) {
    deviceState = DISPENSING;
    alarmActive = false;
  }
}

// ========================================
// SCHEDULE MANAGEMENT
// ========================================
void checkMedicationSchedule() {
  if (deviceState != IDLE || alarmActive) return;
  
  time_t now;
  struct tm timeinfo;
  time(&now);
  localtime_r(&now, &timeinfo);
  
  for (int i = 0; i < scheduleCount; i++) {
    if (!schedules[i].enabled) continue;
    
    if (schedules[i].hour == timeinfo.tm_hour && 
        schedules[i].minute == timeinfo.tm_min) {
      
      if (millis() - schedules[i].lastDispensed < 60000) continue;
      
      Serial.println("⏰ Medication time: " + String(schedules[i].name));
      deviceState = ALARM_RINGING;
      alarmActive = true;
      schedules[i].lastDispensed = millis();
      break;
    }
  }
}

void loadSchedules() {
  scheduleCount = preferences.getInt("schedCount", 0);
  if (scheduleCount > MAX_SCHEDULES) scheduleCount = 0;
  
  for (int i = 0; i < scheduleCount; i++) {
    String key = "sched" + String(i);
    preferences.getBytes(key.c_str(), &schedules[i], sizeof(MedicationSchedule));
  }
  
  Serial.println("✓ Loaded " + String(scheduleCount) + " schedules");
}

void saveSchedules() {
  preferences.putInt("schedCount", scheduleCount);
  
  for (int i = 0; i < scheduleCount; i++) {
    String key = "sched" + String(i);
    preferences.putBytes(key.c_str(), &schedules[i], sizeof(MedicationSchedule));
  }
}

// ========================================
// BATTERY FUNCTIONS
// ========================================
void initBattery() {
  checkBatteryLevel();
  Serial.println("✓ Battery monitoring initialized");
}

float getBatteryVoltage() {
  int rawValue = analogRead(BATTERY_PIN);
  float voltage = (rawValue / 4095.0) * 3.3 * 2.0;
  lastBatteryVoltage = (lastBatteryVoltage * 0.9) + (voltage * 0.1);
  return lastBatteryVoltage;
}

int getBatteryPercentage() {
  float voltage = getBatteryVoltage();
  float percentage = ((voltage - 3.0) / (4.2 - 3.0)) * 100.0;
  percentage = constrain(percentage, 0, 100);
  lastBatteryPercentage = (int)percentage;
  return lastBatteryPercentage;
}

void checkBatteryLevel() {
  int percentage = getBatteryPercentage();
  if (percentage < BATTERY_CRITICAL) {
    Serial.println("⚠ CRITICAL battery: " + String(percentage) + "%");
  } else if (percentage < BATTERY_LOW_THRESHOLD) {
    Serial.println("⚠ Low battery: " + String(percentage) + "%");
  }
}

// ========================================
// HTTP SERVER
// ========================================
void initHTTPServer() {
  server.on("/api/health", HTTP_GET, []() {
    server.send(200, "application/json", "{\"status\":\"ok\"}");
  });
  
  server.on("/api/status", HTTP_GET, []() {
    String json = "{\"battery\":" + String(getBatteryPercentage()) + 
                  ",\"state\":\"" + String(deviceState) + "\"}";
    server.send(200, "application/json", json);
  });
  
  server.on("/api/dispense", HTTP_POST, []() {
    triggerManualDispense();
    server.send(200, "application/json", "{\"success\":true}");
  });
}

// ========================================
// BLE SETUP
// ========================================
void initBLE() {
  BLEDevice::init(BLE_DEVICE_NAME);
  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new MyServerCallbacks());
  
  BLEService *pService = pServer->createService(SERVICE_UUID);
  
  pCharacteristic = pService->createCharacteristic(
    CHARACTERISTIC_UUID,
    BLECharacteristic::PROPERTY_READ |
    BLECharacteristic::PROPERTY_WRITE |
    BLECharacteristic::PROPERTY_NOTIFY
  );
  
  pCharacteristic->setCallbacks(new MyCallbacks());
  pCharacteristic->addDescriptor(new BLE2902());
  
  pService->start();
  
  BLEAdvertising *pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(SERVICE_UUID);
  pAdvertising->setScanResponse(true);
  BLEDevice::startAdvertising();
}
