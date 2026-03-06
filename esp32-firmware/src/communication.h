#ifndef COMMUNICATION_H
#define COMMUNICATION_H

#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <ArduinoJson.h>
#include "config.h"
#include "dispensing.h"
#include "battery.h"

extern WebServer server;
extern BLEServer* pServer;
extern BLECharacteristic* pCharacteristic;

bool deviceConnected = false;
bool oldDeviceConnected = false;

// BLE Callbacks
class MyServerCallbacks: public BLEServerCallbacks {
    void onConnect(BLEServer* pServer) {
      deviceConnected = true;
      Serial.println("BLE Client Connected");
    };

    void onDisconnect(BLEServer* pServer) {
      deviceConnected = false;
      Serial.println("BLE Client Disconnected");
    }
};

class MyCallbacks: public BLECharacteristicCallbacks {
    void onWrite(BLECharacteristic *pCharacteristic) {
      std::string value = pCharacteristic->getValue();
      
      if (value.length() > 0) {
        Serial.println("BLE Received: " + String(value.c_str()));
        handleBLECommand(value.c_str());
      }
    }
};

// Initialize BLE
void initBLE() {
  BLEDevice::init(BLE_DEVICE_NAME);
  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new MyServerCallbacks());
  
  BLEService *pService = pServer->createService(SERVICE_UUID);
  
  pCharacteristic = pService->createCharacteristic(
                      CHARACTERISTIC_UUID,
                      BLECharacteristic::PROPERTY_READ |
                      BLECharacteristic::PROPERTY_WRITE |
                      BLECharacteristic::PROPERTY_NOTIFY |
                      BLECharacteristic::PROPERTY_INDICATE
                    );
  
  pCharacteristic->setCallbacks(new MyCallbacks());
  pCharacteristic->addDescriptor(new BLE2902());
  
  pService->start();
  
  BLEAdvertising *pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(SERVICE_UUID);
  pAdvertising->setScanResponse(true);
  pAdvertising->setMinPreferred(0x06);
  pAdvertising->setMinPreferred(0x12);
  BLEDevice::startAdvertising();
  
  Serial.println("BLE initialized and advertising");
}

// Initialize HTTP Server
void initHTTPServer() {
  // CORS headers
  server.enableCORS(true);
  
  // Health check endpoint (app uses this to verify connection)
  server.on("/api/health", HTTP_GET, []() {
    server.send(200, "application/json", "{\"status\":\"ok\"}");
  });
  
  // GET /api/status - Get device status
  server.on("/api/status", HTTP_GET, handleStatus);
  server.on("/status", HTTP_GET, handleStatus); // Legacy support
  
  // GET /api/schedules - Get all schedules
  server.on("/api/schedules", HTTP_GET, handleGetSchedules);
  server.on("/schedules", HTTP_GET, handleGetSchedules); // Legacy support
  
  // POST /api/schedules - Add new schedule
  server.on("/api/schedules", HTTP_POST, handleAddSchedule);
  server.on("/schedules", HTTP_POST, handleAddSchedule); // Legacy support
  
  // DELETE /api/schedules/:id - Delete specific schedule
  server.on("/api/schedules", HTTP_DELETE, handleDeleteSchedule);
  
  // DELETE /api/schedules - Clear all schedules
  server.on("/schedules", HTTP_DELETE, handleClearSchedules);
  
  // PUT /api/schedules/:id/toggle - Toggle schedule
  server.on("/api/schedules/toggle", HTTP_PUT, handleToggleSchedule);
  
  // POST /api/dispense - Manual dispense
  server.on("/api/dispense", HTTP_POST, handleManualDispense);
  server.on("/dispense", HTTP_POST, handleManualDispense); // Legacy support
  
  // POST /api/test - Test alarm/servo
  server.on("/api/test", HTTP_POST, handleTest);
  server.on("/test", HTTP_POST, handleTest); // Legacy support
  
  // GET /api/battery - Get battery status
  server.on("/api/battery", HTTP_GET, handleBatteryStatus);
  server.on("/battery", HTTP_GET, handleBatteryStatus); // Legacy support
  
  // GET /api/device/info - Get device information
  server.on("/api/device/info", HTTP_GET, handleDeviceInfo);
  
  // GET /api/signal - Get WiFi signal strength
  server.on("/api/signal", HTTP_GET, handleSignalStrength);
  
  // GET /api/firmware - Check firmware version
  server.on("/api/firmware", HTTP_GET, handleFirmwareInfo);
  
  server.begin();
  Serial.println("HTTP server started on port 80");
}

// HTTP Handlers
void handleStatus() {
  StaticJsonDocument<512> doc;
  
  doc["device"] = "SmartMed Dispenser";
  doc["state"] = deviceState;
  doc["alarmActive"] = alarmActive;
  doc["currentSlot"] = currentSlot;
  doc["battery"] = getBatteryPercentage();
  doc["connected"] = WiFi.softAPgetStationNum() > 0;
  doc["scheduleCount"] = scheduleCount;
  
  String response;
  serializeJson(doc, response);
  
  server.send(200, "application/json", response);
}

void handleGetSchedules() {
  StaticJsonDocument<2048> doc;
  JsonArray array = doc.to<JsonArray>();
  
  for (int i = 0; i < scheduleCount; i++) {
    JsonObject schedule = array.createNestedObject();
    schedule["id"] = i;
    schedule["enabled"] = schedules[i].enabled;
    schedule["hour"] = schedules[i].hour;
    schedule["minute"] = schedules[i].minute;
    schedule["interval"] = schedules[i].intervalHours;
    schedule["name"] = schedules[i].name;
  }
  
  String response;
  serializeJson(doc, response);
  
  server.send(200, "application/json", response);
}

void handleAddSchedule() {
  if (server.hasArg("plain")) {
    StaticJsonDocument<512> doc;
    DeserializationError error = deserializeJson(doc, server.arg("plain"));
    
    if (error) {
      server.send(400, "application/json", "{\"error\":\"Invalid JSON\"}");
      return;
    }
    
    int hour = doc["hour"] | 0;
    int minute = doc["minute"] | 0;
    int interval = doc["interval"] | 0;
    const char* name = doc["name"] | "Medication";
    
    addSchedule(hour, minute, interval, name);
    
    server.send(200, "application/json", "{\"success\":true}");
  } else {
    server.send(400, "application/json", "{\"error\":\"No data\"}");
  }
}

void handleClearSchedules() {
  clearSchedules();
  server.send(200, "application/json", "{\"success\":true}");
}

void handleManualDispense() {
  if (deviceState == IDLE || deviceState == ALARM_RINGING) {
    triggerManualDispense();
    server.send(200, "application/json", "{\"success\":true,\"message\":\"Dispensing started\"}");
  } else {
    server.send(409, "application/json", "{\"error\":\"Device busy\"}");
  }
}

void handleTest() {
  if (server.hasArg("plain")) {
    StaticJsonDocument<256> doc;
    deserializeJson(doc, server.arg("plain"));
    
    String testType = doc["type"] | "";
    
    if (testType == "alarm") {
      digitalWrite(BUZZER_PIN, HIGH);
      delay(500);
      digitalWrite(BUZZER_PIN, LOW);
      server.send(200, "application/json", "{\"success\":true}");
    } else if (testType == "servo") {
      rotateToNextSlot();
      server.send(200, "application/json", "{\"success\":true}");
    } else {
      server.send(400, "application/json", "{\"error\":\"Unknown test type\"}");
    }
  } else {
    server.send(400, "application/json", "{\"error\":\"No data\"}");
  }
}

void handleBatteryStatus() {
  StaticJsonDocument<256> doc;
  
  doc["percentage"] = getBatteryPercentage();
  doc["voltage"] = getBatteryVoltage();
  doc["health"] = getBatteryPercentage(); // Same as percentage for now
  doc["isCharging"] = false; // Implement if you have charging detection
  doc["isLow"] = getBatteryPercentage() < BATTERY_LOW_THRESHOLD;
  
  String response;
  serializeJson(doc, response);
  
  server.send(200, "application/json", response);
}

void handleDeviceInfo() {
  StaticJsonDocument<512> doc;
  
  doc["deviceName"] = "SmartMed Dispenser";
  doc["firmware"] = "1.0.0";
  doc["hardware"] = "ESP32";
  doc["serialNumber"] = String((uint32_t)ESP.getEfuseMac(), HEX);
  doc["uptime"] = millis() / 1000; // seconds
  doc["freeHeap"] = ESP.getFreeHeap();
  doc["slots"] = SLOTS_COUNT;
  
  String response;
  serializeJson(doc, response);
  
  server.send(200, "application/json", response);
}

void handleSignalStrength() {
  StaticJsonDocument<128> doc;
  
  // For AP mode, return number of connected stations as "strength"
  int connectedClients = WiFi.softAPgetStationNum();
  int strength = connectedClients > 0 ? 85 : 0; // Mock signal strength
  
  doc["strength"] = strength;
  doc["rssi"] = -40; // Mock RSSI for AP mode
  doc["quality"] = strength > 70 ? "Excellent" : strength > 50 ? "Good" : "Fair";
  
  String response;
  serializeJson(doc, response);
  
  server.send(200, "application/json", response);
}

void handleFirmwareInfo() {
  StaticJsonDocument<256> doc;
  
  doc["currentVersion"] = "1.0.0";
  doc["latestVersion"] = "1.0.0";
  doc["updateAvailable"] = false;
  doc["releaseNotes"] = "Initial release";
  
  String response;
  serializeJson(doc, response);
  
  server.send(200, "application/json", response);
}

void handleDeleteSchedule() {
  if (server.hasArg("plain")) {
    StaticJsonDocument<256> doc;
    deserializeJson(doc, server.arg("plain"));
    
    int scheduleId = doc["id"] | -1;
    
    if (scheduleId >= 0 && scheduleId < scheduleCount) {
      // Shift schedules down to remove the deleted one
      for (int i = scheduleId; i < scheduleCount - 1; i++) {
        schedules[i] = schedules[i + 1];
      }
      scheduleCount--;
      saveSchedules();
      
      server.send(200, "application/json", "{\"success\":true}");
    } else {
      server.send(404, "application/json", "{\"error\":\"Schedule not found\"}");
    }
  } else {
    server.send(400, "application/json", "{\"error\":\"No data\"}");
  }
}

void handleToggleSchedule() {
  if (server.hasArg("plain")) {
    StaticJsonDocument<256> doc;
    deserializeJson(doc, server.arg("plain"));
    
    int scheduleId = doc["id"] | -1;
    bool enabled = doc["enabled"] | false;
    
    if (scheduleId >= 0 && scheduleId < scheduleCount) {
      schedules[scheduleId].enabled = enabled;
      saveSchedules();
      
      server.send(200, "application/json", "{\"success\":true}");
    } else {
      server.send(404, "application/json", "{\"error\":\"Schedule not found\"}");
    }
  } else {
    server.send(400, "application/json", "{\"error\":\"No data\"}");
  }
}

// Handle BLE commands
void handleBLECommand(const char* command) {
  StaticJsonDocument<512> doc;
  DeserializationError error = deserializeJson(doc, command);
  
  if (error) {
    Serial.println("BLE JSON parse error");
    return;
  }
  
  String action = doc["action"] | "";
  
  if (action == "getStatus") {
    StaticJsonDocument<512> response;
    response["state"] = deviceState;
    response["battery"] = getBatteryPercentage();
    response["scheduleCount"] = scheduleCount;
    response["alarmActive"] = alarmActive;
    
    String responseStr;
    serializeJson(response, responseStr);
    pCharacteristic->setValue(responseStr.c_str());
    pCharacteristic->notify();
  }
  else if (action == "dispense") {
    if (deviceState == IDLE) {
      deviceState = ALARM_TRIGGERED;
      alarmActive = true;
      
      StaticJsonDocument<128> response;
      response["success"] = true;
      String responseStr;
      serializeJson(response, responseStr);
      pCharacteristic->setValue(responseStr.c_str());
      pCharacteristic->notify();
    }
  }
  else if (action == "addSchedule") {
    int hour = doc["hour"] | 0;
    int minute = doc["minute"] | 0;
    int interval = doc["interval"] | 0;
    const char* name = doc["name"] | "Medication";
    
    addSchedule(hour, minute, interval, name);
    
    StaticJsonDocument<128> response;
    response["success"] = true;
    String responseStr;
    serializeJson(response, responseStr);
    pCharacteristic->setValue(responseStr.c_str());
    pCharacteristic->notify();
  }
  else if (action == "toggleSchedule") {
    int scheduleId = doc["id"] | -1;
    bool enabled = doc["enabled"] | false;
    
    if (scheduleId >= 0 && scheduleId < scheduleCount) {
      schedules[scheduleId].enabled = enabled;
      saveSchedules();
      
      StaticJsonDocument<128> response;
      response["success"] = true;
      String responseStr;
      serializeJson(response, responseStr);
      pCharacteristic->setValue(responseStr.c_str());
      pCharacteristic->notify();
    }
  }
}

#endif
