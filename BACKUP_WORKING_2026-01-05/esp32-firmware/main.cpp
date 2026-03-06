// ============================================
// SMARTMED DISPENSER - WiFi App Connection
// WiFi AP + HTTP API + Servo + Buzzer
// ============================================
#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <ESP32Servo.h>

// Pin definitions
#define SERVO_PIN 18
#define BUZZER_PIN 19
#define LED_PIN 2

// WiFi AP credentials - MUST MATCH APP CONFIG
const char* AP_SSID = "SmartMed_Device";
const char* AP_PASSWORD = "smartmed123";

// Global objects
Servo pillServo;
WebServer server(80);
int currentSlot = 0;

void buzz(int ms) {
  digitalWrite(BUZZER_PIN, HIGH);
  delay(ms);
  digitalWrite(BUZZER_PIN, LOW);
}

void rotateServo() {
  currentSlot = (currentSlot + 1) % 6;
  int angle = currentSlot * 30;
  Serial.print("Rotating to slot ");
  Serial.print(currentSlot);
  Serial.print(" (");
  Serial.print(angle);
  Serial.println("°)");
  pillServo.write(angle);
}

void initHTTPServer() {
  server.enableCORS(true);
  
  // Root endpoint
  server.on("/", HTTP_GET, []() {
    server.send(200, "text/html", "<h1>SmartMed Device</h1><p>Connected!</p>");
  });
  
  // Health check - app uses this
  server.on("/api/health", HTTP_GET, []() {
    Serial.println("Health check from app");
    server.send(200, "application/json", "{\"status\":\"ok\"}");
  });
  
  // Status endpoint
  server.on("/api/status", HTTP_GET, []() {
    Serial.println("Status request from app");
    String json = "{\"device\":\"SmartMed\",\"connected\":true,\"slot\":" + String(currentSlot) + ",\"battery\":100}";
    server.send(200, "application/json", json);
  });
  
  // Dispense endpoint - THIS IS THE KEY ONE
  server.on("/api/dispense", HTTP_POST, []() {
    Serial.println("\n>>> DISPENSE COMMAND FROM APP <<<");
    buzz(200);
    rotateServo();
    buzz(100);
    server.send(200, "application/json", "{\"success\":true,\"message\":\"Dispensed\"}");
  });
  
  // Also handle GET for dispense (easier testing)
  server.on("/api/dispense", HTTP_GET, []() {
    Serial.println("\n>>> DISPENSE (GET) FROM APP <<<");
    buzz(200);
    rotateServo();
    buzz(100);
    server.send(200, "application/json", "{\"success\":true}");
  });
  
  // Test buzzer
  server.on("/api/test", HTTP_POST, []() {
    Serial.println(">>> TEST BUZZER <<<");
    buzz(100);
    server.send(200, "application/json", "{\"success\":true}");
  });
  
  server.on("/api/test", HTTP_GET, []() {
    Serial.println(">>> TEST BUZZER (GET) <<<");
    buzz(100);
    server.send(200, "application/json", "{\"success\":true}");
  });
  
  // Schedules endpoint (placeholder)
  server.on("/api/schedules", HTTP_GET, []() {
    server.send(200, "application/json", "[]");
  });
  
  server.on("/api/schedules", HTTP_POST, []() {
    Serial.println("Schedule added from app");
    server.send(200, "application/json", "{\"success\":true}");
  });
  
  server.begin();
  Serial.println("✓ HTTP server started on port 80");
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(LED_PIN, LOW);
  
  Serial.println("\n==========================================");
  Serial.println("   SMARTMED DISPENSER v1.0");
  Serial.println("   WiFi App Connection Mode");
  Serial.println("==========================================\n");
  
  // Startup buzz
  buzz(500);
  delay(200);
  
  // Init servo
  pillServo.attach(SERVO_PIN);
  pillServo.write(0);
  Serial.println("✓ Servo initialized on GPIO 18");
  
  // Init WiFi AP
  WiFi.mode(WIFI_AP);
  WiFi.softAP(AP_SSID, AP_PASSWORD);
  Serial.println("✓ WiFi AP started");
  
  // Init HTTP server
  initHTTPServer();
  
  Serial.println("\n==========================================");
  Serial.println("   READY FOR APP CONNECTION!");
  Serial.println("==========================================");
  Serial.print("WiFi Network: ");
  Serial.println(AP_SSID);
  Serial.print("Password: ");
  Serial.println(AP_PASSWORD);
  Serial.print("IP Address: ");
  Serial.println(WiFi.softAPIP());
  Serial.println("==========================================");
  Serial.println("\nOn your Android phone:");
  Serial.println("1. Connect WiFi to 'SmartMed_Device'");
  Serial.println("2. Password: smartmed123");
  Serial.println("3. Open SmartMed app");
  Serial.println("4. Go to Device Connection");
  Serial.println("5. Select 'WiFi' connection");
  Serial.println("==========================================\n");
  
  // Ready - 3 beeps
  for(int i=0; i<3; i++) {
    buzz(100);
    delay(100);
  }
  
  digitalWrite(LED_PIN, HIGH);
}

void loop() {
  server.handleClient();
  
  // Show connected clients
  static unsigned long lastCheck = 0;
  static int lastClients = -1;
  int clients = WiFi.softAPgetStationNum();
  
  if (clients != lastClients) {
    Serial.print("Connected clients: ");
    Serial.println(clients);
    lastClients = clients;
    
    if (clients > 0) {
      buzz(50); // Short beep when client connects
    }
  }
  
  delay(10);
}
