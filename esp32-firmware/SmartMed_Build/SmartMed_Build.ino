// ============================================
// SMARTMED DISPENSER - Full Scheduling System
// WiFi AP + HTTP API + Schedules + Storage
// With VL53L0X Time-of-Flight Sensor
// ============================================
#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <ESP32Servo.h>
#include <ArduinoJson.h>
#include <Preferences.h>
#include <Wire.h>
#include <VL53L0X.h>

// Pin definitions
#define SERVO1_PIN 18  // Servo for Slot 1 (Medicine 1) - 180° standard servo
#define SERVO2_PIN 5   // Servo for Slot 2 (Medicine 2) - 180° standard servo
#define BUZZER_PIN 19
// VL53L0X uses I2C: SDA=GPIO21, SCL=GPIO22 (ESP32 defaults)

// 180° standard position servo settings
// write(0) = 0 degrees, write(90) = center, write(180) = 180 degrees
#define SERVO_DEFAULT_HOME 0        // Default home angle (degrees)
#define SERVO_DEFAULT_DISPENSE 180  // Default dispense angle (degrees)
#define SERVO_DEFAULT_HOLD 500      // Default hold time at dispense position (ms)
#define SERVO_DEFAULT_MOVE 500      // Default time for servo to reach position (ms)

// WiFi AP credentials
const char* AP_SSID = "SmartMed_Device";
const char* AP_PASSWORD = "smartmed123";

// Schedule structure
struct Schedule {
  int id;
  char name[32];
  int hour;
  int minute;
  bool enabled;
  int interval;  // hours between doses (0 = once daily)
  int slot;      // 1 = Servo 1 (Medicine 1), 2 = Servo 2 (Medicine 2)
  unsigned long lastDispensed;
  bool dispensedToday;
};

#define MAX_SCHEDULES 10

// Global objects
Servo servo1;  // Slot 1 - Medicine 1 (360° continuous rotation)
Servo servo2;  // Slot 2 - Medicine 2 (360° continuous rotation)
WebServer server(80);
Preferences preferences;
VL53L0X tofSensor;
bool tofSensorReady = false;

// TOF sensor variables
int lastDistance = 0;           // Last measured distance in mm
bool medicineTakenByTOF = false; // Detected medicine pickup
int emptyThreshold = 50;        // Distance (mm) when container is empty/medicine taken

// Auto-calibration variables for TOF sensor
int tofBaselineDistance = 0;     // Auto-calibrated baseline distance (average of readings on boot)
bool tofCalibrated = false;      // Whether calibration is complete
const int TOF_CHANGE_THRESHOLD = 5;  // Distance change (mm) to detect drawer opened
const int TOF_CALIBRATION_SAMPLES = 4;  // Number of samples for calibration

// User-configurable TOF ranges (saved to flash)
// Buzzer stop range: when TOF reads within this range, alarm/buzzer stops (pill taken)
int tofBuzzerStopMin = 116;   // Min mm to stop buzzer (e.g. drawer opened/pill removed)
int tofBuzzerStopMax = 120;   // Max mm to stop buzzer
// Drawer closed range: normal resting measurement when drawer is closed
int tofDrawerClosedMin = 102; // Min mm for drawer closed
int tofDrawerClosedMax = 107; // Max mm for drawer closed
bool tofRangesConfigured = false; // Whether user has set custom ranges

// Schedule storage
Schedule schedules[MAX_SCHEDULES];
int scheduleCount = 0;
int nextScheduleId = 1;

// Time tracking (millis-based clock)
int currentHour = 8;
int currentMinute = 0;
int currentSecond = 0;
unsigned long lastSecondUpdate = 0;

// Track last triggered time per schedule ID to prevent re-triggering
// Stores: scheduleId -> (hour * 60 + minute) when last triggered
struct TriggeredEntry {
  int scheduleId;
  int triggeredAtMinute;  // hour * 60 + minute
};
#define MAX_TRIGGERED 20
TriggeredEntry triggeredLog[MAX_TRIGGERED];
int triggeredCount = 0;

// Alarm state
bool alarmActive = false;
bool medicineTaken = false;

// Alarm settings (saved to flash)
int alarmDuration = 30;  // seconds (10-60)
int alarmPattern = 0;    // 0=Standard, 1=Gentle, 2=Urgent, 3=Melody

// Servo calibration settings (per-slot, saved to flash)
// Disk specs: 2" diameter (1" radius), one pill hole
// 180° servo: home angle = hole away from funnel, dispense angle = hole over funnel
struct ServoCalibration {
  int homeAngle;       // 0-180: rest position (hole away from funnel)
  int dispenseAngle;   // 0-180: dispense position (hole aligned with funnel)
  int holdTime;        // ms to hold at dispense angle (pill falls through)
  int moveDelay;       // ms to allow servo to reach target position
  int jiggleAngle;     // 0-45: angle to jiggle to before dispensing (pill seating)
  int jiggleCount;     // 0-20: number of back-and-forth jiggles
  int jiggleDelay;     // ms to wait between each jiggle move
};
ServoCalibration cal1 = {0, 180, 500, 500, 15, 5, 150};  // Slot 1 defaults
ServoCalibration cal2 = {0, 180, 500, 500, 15, 5, 150};  // Slot 2 defaults

// Forward declarations
void saveAlarmSettings();
void loadAlarmSettings();
void saveCalibration();
void loadCalibration();
void saveTofCalibration();
void loadTofCalibration();
int readTOFDistance();  // Forward declaration for calibration

// ============================================
// UTILITY FUNCTIONS
// ============================================

void buzz(int ms) {
  digitalWrite(BUZZER_PIN, HIGH);
  delay(ms);
  digitalWrite(BUZZER_PIN, LOW);
}

void buzzPattern(int count, int onMs, int offMs) {
  for (int i = 0; i < count; i++) {
    buzz(onMs);
    if (i < count - 1) delay(offMs);
  }
}

// ============================================
// VL53L0X TOF SENSOR FUNCTIONS
// ============================================

// Initialize the TOF sensor (with retry logic)
unsigned long lastTOFRetry = 0;        // For auto-retry in loop
int tofRetryCount = 0;                  // How many auto-retries done
const int TOF_MAX_AUTO_RETRIES = 10;    // Stop auto-retrying after this many
const unsigned long TOF_RETRY_INTERVAL = 5000; // Retry every 5 seconds

bool tryInitTOF() {
  Wire.begin();  // Use default I2C pins (SDA=21, SCL=22)
  delay(50);     // Let I2C bus settle
  
  tofSensor.setTimeout(500);
  if (tofSensor.init()) {
    tofSensorReady = true;
    tofSensor.setMeasurementTimingBudget(50000);  // 50ms for better accuracy
    tofSensor.startContinuous();
    Serial.println("VL53L0X TOF sensor initialized!");
    return true;
  }
  return false;
}

void initTOFSensor() {
  Serial.println("Initializing VL53L0X TOF sensor...");
  
  // Try up to 3 times at boot with increasing delays
  for (int attempt = 1; attempt <= 3; attempt++) {
    Serial.printf("  Attempt %d/3...", attempt);
    if (tryInitTOF()) {
      return;  // Success!
    }
    Serial.println(" failed");
    if (attempt < 3) {
      delay(500 * attempt);  // 500ms, 1000ms between attempts
    }
  }
  
  tofSensorReady = false;
  tofRetryCount = 0;
  lastTOFRetry = millis();
  Serial.println("WARNING: VL53L0X sensor not found after 3 attempts!");
  Serial.println("  -> Will auto-retry every 5 seconds (up to 10 times)");
  Serial.println("  -> Or use the app to trigger re-init manually");
  Serial.println("  -> Check wiring: SDA=GPIO21, SCL=GPIO22, VCC=3.3V, GND=GND");
}

// Auto-calibrate TOF sensor by taking multiple readings and averaging them
void calibrateTOFSensor() {
  if (!tofSensorReady) {
    Serial.println("TOF: Cannot calibrate - sensor not ready");
    return;
  }
  
  Serial.println("\n>>> TOF SENSOR AUTO-CALIBRATION <<<");
  Serial.printf("Taking %d samples...\n", TOF_CALIBRATION_SAMPLES);
  
  int readings[TOF_CALIBRATION_SAMPLES];
  int validReadings = 0;
  int sum = 0;
  
  // Take multiple readings with small delays
  for (int i = 0; i < TOF_CALIBRATION_SAMPLES; i++) {
    delay(100);  // Wait between readings for stability
    int distance = readTOFDistance();
    
    if (distance > 0 && distance < 500) {  // Valid reading (0-500mm range)
      readings[validReadings] = distance;
      sum += distance;
      validReadings++;
      Serial.printf("  Sample %d: %d mm\n", i + 1, distance);
    } else {
      Serial.printf("  Sample %d: INVALID (%d mm)\n", i + 1, distance);
    }
  }
  
  if (validReadings >= 2) {  // Need at least 2 valid readings
    tofBaselineDistance = sum / validReadings;
    tofCalibrated = true;
    Serial.printf("\n>>> TOF CALIBRATED! Baseline: %d mm <<<\n", tofBaselineDistance);
    Serial.printf("Drawer OPEN detection: >= %d mm (baseline + %d)\n", 
                  tofBaselineDistance + TOF_CHANGE_THRESHOLD, TOF_CHANGE_THRESHOLD);
    Serial.printf("Drawer CLOSED detection: %d-%d mm (baseline +/- 3)\n", 
                  tofBaselineDistance - 3, tofBaselineDistance + 3);
  } else {
    tofCalibrated = false;
    Serial.println(">>> TOF CALIBRATION FAILED - not enough valid readings <<<");
  }
}

// Read distance from TOF sensor (returns mm, or -1 if error)
int readTOFDistance() {
  if (!tofSensorReady) return -1;
  
  int distance = tofSensor.readRangeContinuousMillimeters();
  
  if (tofSensor.timeoutOccurred()) {
    Serial.println("TOF sensor timeout!");
    return -1;
  }
  
  lastDistance = distance;
  return distance;
}

// Check if medicine was taken (distance increased = medicine removed)
bool checkMedicineTaken(int baselineDistance) {
  int currentDistance = readTOFDistance();
  if (currentDistance < 0) return false;
  
  // If distance increased significantly, medicine was taken
  if (currentDistance > baselineDistance + emptyThreshold) {
    return true;
  }
  return false;
}

// Get medicine level as percentage (0-100%)
int getMedicineLevel(int maxDistance) {
  int distance = readTOFDistance();
  if (distance < 0 || maxDistance <= 0) return -1;
  
  // Closer distance = more medicine = higher level
  int level = 100 - ((distance * 100) / maxDistance);
  if (level < 0) level = 0;
  if (level > 100) level = 100;
  return level;
}

// Pattern 0: Standard beeps
void playStandardBeep() {
  buzz(150);
  delay(100);
}

// Pattern 1: Gentle - soft double beep
void playGentleBeep() {
  buzz(50);
  delay(50);
  buzz(50);
  delay(300);
}

// Pattern 2: Urgent - rapid triple beep
void playUrgentBeep() {
  buzz(100);
  delay(50);
  buzz(100);
  delay(50);
  buzz(100);
  delay(100);
}

// Pattern 3: Melody - musical pattern
void playMelodyBeep() {
  // "Dee-dee-DEEEE"
  buzz(80);
  delay(60);
  buzz(80);
  delay(60);
  buzz(250);
  delay(200);
}

// Play current alarm pattern once
void playAlarmPattern() {
  switch (alarmPattern) {
    case 1: playGentleBeep(); break;
    case 2: playUrgentBeep(); break;
    case 3: playMelodyBeep(); break;
    default: playStandardBeep(); break;
  }
}

// Play a fun melody pattern using different beep durations
// Pattern: ♪ Short-Short-Long, Short-Short-Long ♪
void playMelodyPattern() {
  // Pattern 1: "Dee-dee-DEEEE" (like a notification)
  buzz(80);   // short
  delay(60);
  buzz(80);   // short
  delay(60);
  buzz(250);  // long
  delay(200);
  
  // Pattern 2: Quick triple beep
  buzz(60);
  delay(40);
  buzz(60);
  delay(40);
  buzz(60);
  delay(200);
  
  // Pattern 3: Rising effect (short to long)
  buzz(50);
  delay(30);
  buzz(100);
  delay(30);
  buzz(150);
  delay(30);
  buzz(200);
}

// TOF Sensor drawer detection with configurable ranges
// User can set:
//   - Buzzer stop range: TOF reads in this mm range → alarm stops (pill taken)
//   - Drawer closed range: normal resting distance when drawer is closed
// Falls back to auto-calibrated baseline if no custom ranges set

// Alarm with configurable duration - stops early if medicine taken (TOF sensor)!
void alarmWithDuration() {
  Serial.printf(">>> %d SECOND ALARM STARTED (pattern %d) <<<\n", alarmDuration, alarmPattern);
  
  // Determine which detection mode to use
  bool useCustomRanges = tofRangesConfigured && tofSensorReady;
  
  if (useCustomRanges) {
    Serial.println(">>> TOF using CUSTOM ranges <<<");
    Serial.printf("Buzzer STOP range: %d-%d mm\n", tofBuzzerStopMin, tofBuzzerStopMax);
    Serial.printf("Drawer CLOSED range: %d-%d mm\n", tofDrawerClosedMin, tofDrawerClosedMax);
    Serial.println("Alarm will stop when TOF reads within buzzer stop range");
  } else {
    Serial.println(">>> TOF using AUTO-CALIBRATED mode (no custom ranges set) <<<");
    Serial.println(">>> Open/close drawer to stop alarm <<<");
  }
  
  // TOF State machine (used only for auto-calibrated fallback mode)
  int tofState = 0;
  
  // Use auto-calibrated baseline for fallback mode
  int baselineDistance = -1;
  if (tofSensorReady && !useCustomRanges) {
    if (tofCalibrated) {
      baselineDistance = tofBaselineDistance;
      Serial.printf("TOF Auto-Calibrated Baseline: %d mm\n", baselineDistance);
      Serial.printf("Drawer OPEN threshold: >= %d mm\n", baselineDistance + TOF_CHANGE_THRESHOLD);
      Serial.printf("Drawer CLOSED range: %d-%d mm\n", baselineDistance - 3, baselineDistance + 3);
    } else {
      baselineDistance = readTOFDistance();
      Serial.printf("TOF Fallback Baseline: %d mm (sensor not calibrated)\n", baselineDistance);
    }
  }
  
  unsigned long startTime = millis();
  unsigned long duration = alarmDuration * 1000UL;
  int loopCount = 0;
  alarmActive = true;
  medicineTaken = false;
  medicineTakenByTOF = false;
  
  while (millis() - startTime < duration) {
    if (tofSensorReady) {
      int currentDistance = readTOFDistance();
      
      if (currentDistance > 0) {
        // === MODE 1: Custom range detection (user-configured) ===
        if (useCustomRanges) {
          // Check if TOF reading falls within the "buzzer stop" range
          if (currentDistance >= tofBuzzerStopMin && currentDistance <= tofBuzzerStopMax) {
            Serial.printf("\n*** TOF READING %d mm IN BUZZER STOP RANGE (%d-%d mm) - MEDICINE TAKEN! ***\n", 
                          currentDistance, tofBuzzerStopMin, tofBuzzerStopMax);
            medicineTaken = true;
            medicineTakenByTOF = true;
            
            // Confirmation beeps (success sound!)
            buzz(150);
            delay(80);
            buzz(150);
            delay(80);
            buzz(250);
            
            alarmActive = false;
            Serial.println(">>> ALARM STOPPED - MEDICINE TAKEN (TOF RANGE MATCH) <<<");
            return;  // Exit alarm early
          }
          
          // Debug print every 20 loops
          if (loopCount % 20 == 0) {
            bool inClosedRange = (currentDistance >= tofDrawerClosedMin && currentDistance <= tofDrawerClosedMax);
            Serial.printf("TOF: %d mm | Stop range: %d-%d | Closed range: %d-%d | Drawer: %s\n", 
                          currentDistance, tofBuzzerStopMin, tofBuzzerStopMax,
                          tofDrawerClosedMin, tofDrawerClosedMax,
                          inClosedRange ? "CLOSED" : "OPEN/MOVING");
          }
        }
        // === MODE 2: Auto-calibrated state machine (legacy fallback) ===
        else if (baselineDistance > 0) {
          // State 0: Waiting for drawer to open (distance increases by >= 5mm)
          if (tofState == 0) {
            if (currentDistance >= baselineDistance + TOF_CHANGE_THRESHOLD) {
              tofState = 1;
              Serial.printf("\n*** DRAWER OPENED! Distance: %d mm (baseline was %d mm) ***\n", 
                            currentDistance, baselineDistance);
              Serial.println("Waiting for drawer to close...");
            }
          }
          // State 1: Drawer is open, waiting for it to close (return to baseline +/- 3mm)
          else if (tofState == 1) {
            if (currentDistance >= baselineDistance - 3 && currentDistance <= baselineDistance + 3) {
              Serial.printf("\n*** DRAWER CLOSED! Distance: %d mm (baseline: %d mm) - MEDICINE TAKEN! ***\n", 
                            currentDistance, baselineDistance);
              medicineTaken = true;
              medicineTakenByTOF = true;
              
              buzz(150);
              delay(80);
              buzz(150);
              delay(80);
              buzz(250);
              
              alarmActive = false;
              Serial.println(">>> ALARM STOPPED - MEDICINE TAKEN (DRAWER CYCLE COMPLETE) <<<");
              return;
            }
          }
          
          if (loopCount % 20 == 0) {
            Serial.printf("TOF: %d mm (baseline: %d), State: %s\n", currentDistance, baselineDistance,
                          tofState == 0 ? "waiting for drawer open" : "drawer open, waiting for close");
          }
        }
      }
    }
    
    // Play current alarm pattern
    playAlarmPattern();
    
    loopCount++;
    
    // Handle HTTP requests during alarm so app stays responsive
    server.handleClient();
    
    delay(100);  // Small delay for responsive sensor
    
    // Print progress every 10 loops
    if (loopCount % 10 == 0) {
      int remaining = (duration - (millis() - startTime)) / 1000;
      Serial.printf("Alarm: %d seconds remaining\n", remaining);
    }
  }
  
  // Alarm finished without medicine taken
  alarmActive = false;
  Serial.println(">>> ALARM ENDED (no medicine taken) <<<");
}

// Move 180° servo with Home → 0° → 180° full rotation dispense logic
// Sequence: homeAngle → 0° → 180° (hold for pill drop) → homeAngle
// Uses per-slot calibration settings for angles and timing
void rotateServo(int slot) {
  Servo* targetServo = (slot == 1) ? &servo1 : &servo2;
  int targetPin = (slot == 1) ? SERVO1_PIN : SERVO2_PIN;
  ServoCalibration& cal = (slot == 1) ? cal1 : cal2;
  
  Serial.printf(">>> DISPENSING SLOT %d <<<\n", slot);
  Serial.printf("  Sequence: Home(%d°) -> 0° -> 180° (hold %dms) -> Home(%d°)\n",
                cal.homeAngle, cal.holdTime, cal.homeAngle);
  Serial.printf("  Jiggle: %d° x %d, moveDelay=%dms\n",
                cal.jiggleAngle, cal.jiggleCount, cal.moveDelay);
  
  // Attach servo only when needed (prevents drift from continuous PWM)
  targetServo->attach(targetPin);
  delay(50);  // Let servo initialize
  
  // Step 1: Go to home angle (starting position)
  Serial.printf("  [1/5] Moving to HOME angle: %d°\n", cal.homeAngle);
  targetServo->write(cal.homeAngle);
  delay(cal.moveDelay);
  
  // Jiggle to seat the pill before dispensing
  if (cal.jiggleCount > 0 && cal.jiggleAngle > 0) {
    Serial.printf("  Jiggling %d° x %d times to seat pill...\n", cal.jiggleAngle, cal.jiggleCount);
    for (int j = 0; j < cal.jiggleCount; j++) {
      targetServo->write(cal.jiggleAngle);
      delay(cal.jiggleDelay);
      targetServo->write(cal.homeAngle);
      delay(cal.jiggleDelay);
      Serial.printf("  Jiggle %d/%d done\n", j + 1, cal.jiggleCount);
    }
    Serial.println("  Jiggle complete - pill should be seated");
  }
  
  // Step 2: Rotate from home to 0° (zero position)
  Serial.printf("  [2/5] Rotating to ZERO: %d° -> 0°\n", cal.homeAngle);
  targetServo->write(0);
  delay(cal.moveDelay);
  
  // Step 3: Full 180° rotation (dispense sweep)
  Serial.println("  [3/5] Full 180° DISPENSE rotation: 0° -> 180°");
  targetServo->write(180);
  delay(cal.moveDelay);
  
  // Step 4: Hold at 180° for pill to fall through
  Serial.printf("  [4/5] Holding at 180° for %dms (pill drops)\n", cal.holdTime);
  delay(cal.holdTime);
  
  // Step 5: Return to home angle
  Serial.printf("  [5/5] Returning to HOME: 180° -> %d°\n", cal.homeAngle);
  targetServo->write(cal.homeAngle);
  delay(cal.moveDelay);
  
  // Detach to prevent drift/jitter
  delay(50);
  targetServo->detach();
  
  Serial.printf(">>> SLOT %d DISPENSE COMPLETE <<<\n", slot);
}

// Move both 180° servos simultaneously: Home → 0° → 180° (hold) → Home
void rotateBothServos() {
  Serial.println(">>> DISPENSING BOTH SLOTS SIMULTANEOUSLY <<<");
  Serial.printf("  Slot 1: Home(%d°) -> 0° -> 180° -> Home(%d°)\n", cal1.homeAngle, cal1.homeAngle);
  Serial.printf("  Slot 2: Home(%d°) -> 0° -> 180° -> Home(%d°)\n", cal2.homeAngle, cal2.homeAngle);
  
  int maxMoveDelay = max(cal1.moveDelay, cal2.moveDelay);
  int maxHoldTime = max(cal1.holdTime, cal2.holdTime);
  
  // Attach both servos only when needed
  servo1.attach(SERVO1_PIN);
  servo2.attach(SERVO2_PIN);
  delay(50);
  
  // Step 1: Go to home angles
  Serial.println("  [1/5] Moving to HOME angles");
  servo1.write(cal1.homeAngle);
  servo2.write(cal2.homeAngle);
  delay(maxMoveDelay);
  
  // Jiggle both to seat pills
  int maxJiggleCount = max(cal1.jiggleCount, cal2.jiggleCount);
  if (maxJiggleCount > 0) {
    Serial.println("  Jiggling both servos to seat pills...");
    for (int j = 0; j < maxJiggleCount; j++) {
      if (j < cal1.jiggleCount && cal1.jiggleAngle > 0) servo1.write(cal1.jiggleAngle);
      if (j < cal2.jiggleCount && cal2.jiggleAngle > 0) servo2.write(cal2.jiggleAngle);
      delay(max(cal1.jiggleDelay, cal2.jiggleDelay));
      if (j < cal1.jiggleCount) servo1.write(cal1.homeAngle);
      if (j < cal2.jiggleCount) servo2.write(cal2.homeAngle);
      delay(max(cal1.jiggleDelay, cal2.jiggleDelay));
    }
    Serial.println("  Jiggle complete");
  }
  
  // Step 2: Both rotate to 0°
  Serial.println("  [2/5] Rotating to ZERO: 0°");
  servo1.write(0);
  servo2.write(0);
  delay(maxMoveDelay);
  
  // Step 3: Full 180° rotation
  Serial.println("  [3/5] Full 180° DISPENSE rotation: 0° -> 180°");
  servo1.write(180);
  servo2.write(180);
  delay(maxMoveDelay);
  
  // Step 4: Hold at 180° for pills to fall
  Serial.printf("  [4/5] Holding at 180° for %dms\n", maxHoldTime);
  delay(maxHoldTime);
  
  // Step 5: Return both to home
  Serial.println("  [5/5] Returning to HOME angles");
  servo1.write(cal1.homeAngle);
  servo2.write(cal2.homeAngle);
  delay(maxMoveDelay);
  
  // Detach both to prevent drift/jitter
  delay(50);
  servo1.detach();
  servo2.detach();
  
  Serial.println(">>> BOTH SLOTS DISPENSE COMPLETE <<<");
}

// Called when schedule triggers - dispense with alarm
void dispenseWithAlarm(int slot) {
  Serial.printf("\n>>> SCHEDULED DISPENSE WITH ALARM - SLOT %d <<<\n", slot);
  
  // First rotate servo to dispense
  rotateServo(slot);
  delay(500);
  
  // Then alarm for configured duration
  alarmWithDuration();
}

// Called when both slots trigger at same time
void dispenseWithAlarmBothSlots() {
  Serial.println("\n>>> SCHEDULED DISPENSE WITH ALARM - BOTH SLOTS <<<");
  
  // Dispense both simultaneously
  rotateBothServos();
  delay(500);
  
  // Then alarm for configured duration
  alarmWithDuration();
}

// Manual dispense - just quick beeps (no long alarm)
void dispense(int slot) {
  Serial.printf("\n>>> MANUAL DISPENSE - SLOT %d <<<\n", slot);
  buzz(200);
  delay(100);
  rotateServo(slot);
  delay(500);
  buzzPattern(3, 100, 100);
}

// ============================================
// TIME MANAGEMENT
// ============================================

void updateTime() {
  unsigned long now = millis();
  // Update every second
  if (now - lastSecondUpdate >= 1000) {
    lastSecondUpdate = now;
    currentSecond++;
    
    if (currentSecond >= 60) {
      currentSecond = 0;
      currentMinute++;
      Serial.printf("[TIME] %02d:%02d:00 (minute changed)\n", currentHour, currentMinute);
      
      if (currentMinute >= 60) {
        currentMinute = 0;
        currentHour++;
        if (currentHour >= 24) {
          currentHour = 0;
          for (int i = 0; i < scheduleCount; i++) {
            schedules[i].dispensedToday = false;
          }
          Serial.println("[TIME] Midnight - reset daily flags");
        }
      }
    }
  }
}

String getTimeString() {
  char buf[12];
  sprintf(buf, "%02d:%02d:%02d", currentHour, currentMinute, currentSecond);
  return String(buf);
}

// ============================================
// SCHEDULE STORAGE
// ============================================

void saveSchedules() {
  preferences.begin("schedules", false);
  preferences.putInt("count", scheduleCount);
  preferences.putInt("nextId", nextScheduleId);
  
  for (int i = 0; i < scheduleCount; i++) {
    String key = "sch" + String(i);
    String data = String(schedules[i].id) + "," +
                  String(schedules[i].name) + "," +
                  String(schedules[i].hour) + "," +
                  String(schedules[i].minute) + "," +
                  String(schedules[i].enabled ? 1 : 0) + "," +
                  String(schedules[i].interval) + "," +
                  String(schedules[i].slot);
    preferences.putString(key.c_str(), data);
  }
  preferences.end();
  Serial.printf("Saved %d schedules\n", scheduleCount);
}

void loadSchedules() {
  preferences.begin("schedules", true);
  scheduleCount = preferences.getInt("count", 0);
  nextScheduleId = preferences.getInt("nextId", 1);
  
  for (int i = 0; i < scheduleCount; i++) {
    String key = "sch" + String(i);
    String data = preferences.getString(key.c_str(), "");
    
    if (data.length() > 0) {
      int field = 0;
      int lastComma = -1;
      
      for (unsigned int j = 0; j <= data.length(); j++) {
        if (j == data.length() || data[j] == ',') {
          String value = data.substring(lastComma + 1, j);
          switch (field) {
            case 0: schedules[i].id = value.toInt(); break;
            case 1: strncpy(schedules[i].name, value.c_str(), 31); break;
            case 2: schedules[i].hour = value.toInt(); break;
            case 3: schedules[i].minute = value.toInt(); break;
            case 4: schedules[i].enabled = value.toInt() == 1; break;
            case 5: schedules[i].interval = value.toInt(); break;
            case 6: schedules[i].slot = value.toInt(); break;
          }
          lastComma = j;
          field++;
        }
      }
      // Default slot to 1 if not specified (backward compatibility)
      if (field <= 6) schedules[i].slot = 1;
      schedules[i].lastDispensed = 0;
      schedules[i].dispensedToday = false;
    }
  }
  preferences.end();
  Serial.printf("Loaded %d schedules\n", scheduleCount);
}

// ============================================
// SCHEDULE EXECUTION
// ============================================

// Check if a schedule ID was already triggered at current time
bool wasTriggeredThisMinute(int scheduleId) {
  int currentTimeMinute = currentHour * 60 + currentMinute;
  for (int i = 0; i < triggeredCount; i++) {
    if (triggeredLog[i].scheduleId == scheduleId && 
        triggeredLog[i].triggeredAtMinute == currentTimeMinute) {
      return true;
    }
  }
  return false;
}

// Mark a schedule as triggered at current time
void markTriggered(int scheduleId) {
  int currentTimeMinute = currentHour * 60 + currentMinute;
  
  // Check if already in log
  for (int i = 0; i < triggeredCount; i++) {
    if (triggeredLog[i].scheduleId == scheduleId) {
      triggeredLog[i].triggeredAtMinute = currentTimeMinute;
      return;
    }
  }
  
  // Add new entry
  if (triggeredCount < MAX_TRIGGERED) {
    triggeredLog[triggeredCount].scheduleId = scheduleId;
    triggeredLog[triggeredCount].triggeredAtMinute = currentTimeMinute;
    triggeredCount++;
  }
}

// Clear old trigger entries (not from current minute)
void cleanupTriggeredLog() {
  int currentTimeMinute = currentHour * 60 + currentMinute;
  int writeIdx = 0;
  for (int i = 0; i < triggeredCount; i++) {
    if (triggeredLog[i].triggeredAtMinute == currentTimeMinute) {
      triggeredLog[writeIdx++] = triggeredLog[i];
    }
  }
  triggeredCount = writeIdx;
}

void checkSchedules() {
  static unsigned long lastDebug = 0;
  static int lastCleanupMinute = -1;
  
  // Cleanup old triggered entries when minute changes
  if (currentMinute != lastCleanupMinute) {
    cleanupTriggeredLog();
    lastCleanupMinute = currentMinute;
  }
  
  // Debug output every 2 seconds for better visibility
  if (millis() - lastDebug >= 2000) {
    lastDebug = millis();
    Serial.printf("[CHECK] Time=%02d:%02d:%02d, Schedules=%d\n", currentHour, currentMinute, currentSecond, scheduleCount);
    for (int i = 0; i < scheduleCount; i++) {
      Serial.printf("  [%d] %s @ %02d:%02d slot=%d enabled=%d\n", 
                    schedules[i].id, schedules[i].name, 
                    schedules[i].hour, schedules[i].minute,
                    schedules[i].slot, schedules[i].enabled);
    }
  }
  
  // Collect which slots need to be triggered this minute
  bool triggerSlot1 = false;
  bool triggerSlot2 = false;
  int slot1ScheduleIdx = -1;
  int slot2ScheduleIdx = -1;
  
  for (int i = 0; i < scheduleCount; i++) {
    if (!schedules[i].enabled) continue;
    
    // Check if current time matches schedule time
    if (schedules[i].hour == currentHour && schedules[i].minute == currentMinute) {
      
      // Use separate triggered log (survives schedule reload)
      if (!wasTriggeredThisMinute(schedules[i].id)) {
        if (schedules[i].slot == 1) {
          triggerSlot1 = true;
          slot1ScheduleIdx = i;
        } else if (schedules[i].slot == 2) {
          triggerSlot2 = true;
          slot2ScheduleIdx = i;
        }
      }
    }
  }
  
  // Dispense based on which slots need it
  if (triggerSlot1 && triggerSlot2) {
    // Both slots at same time - dispense simultaneously
    Serial.printf("\n");
    Serial.println("╔══════════════════════════════════════════════╗");
    Serial.println("║     >>> BOTH SLOTS TRIGGERED! <<<            ║");
    Serial.printf("║  Slot 1: %-35s ║\n", schedules[slot1ScheduleIdx].name);
    Serial.printf("║  Slot 2: %-35s ║\n", schedules[slot2ScheduleIdx].name);
    Serial.printf("║  Time: %02d:%02d                                  ║\n", currentHour, currentMinute);
    Serial.println("║  Dispensing both slots simultaneously...      ║");
    Serial.println("╚══════════════════════════════════════════════╝\n");
    
    dispenseWithAlarmBothSlots();
    
    markTriggered(schedules[slot1ScheduleIdx].id);
    markTriggered(schedules[slot2ScheduleIdx].id);
    schedules[slot1ScheduleIdx].lastDispensed = millis();
    schedules[slot2ScheduleIdx].lastDispensed = millis();
    
  } else if (triggerSlot1) {
    Serial.printf("\n");
    Serial.println("╔══════════════════════════════════════════════╗");
    Serial.println("║     >>> SLOT 1 SCHEDULE TRIGGERED! <<<       ║");
    Serial.printf("║  Name: %-37s ║\n", schedules[slot1ScheduleIdx].name);
    Serial.printf("║  Time: %02d:%02d                                  ║\n", currentHour, currentMinute);
    Serial.println("║  Dispensing Slot 1 (Medicine 1)...           ║");
    Serial.println("╚══════════════════════════════════════════════╝\n");
    
    dispenseWithAlarm(1);
    
    markTriggered(schedules[slot1ScheduleIdx].id);
    schedules[slot1ScheduleIdx].lastDispensed = millis();
    
  } else if (triggerSlot2) {
    Serial.printf("\n");
    Serial.println("╔══════════════════════════════════════════════╗");
    Serial.println("║     >>> SLOT 2 SCHEDULE TRIGGERED! <<<       ║");
    Serial.printf("║  Name: %-37s ║\n", schedules[slot2ScheduleIdx].name);
    Serial.printf("║  Time: %02d:%02d                                  ║\n", currentHour, currentMinute);
    Serial.println("║  Dispensing Slot 2 (Medicine 2)...           ║");
    Serial.println("╚══════════════════════════════════════════════╝\n");
    
    dispenseWithAlarm(2);
    
    markTriggered(schedules[slot2ScheduleIdx].id);
    schedules[slot2ScheduleIdx].lastDispensed = millis();
  }
}

// ============================================
// HTTP HANDLERS
// ============================================

void handleRoot() {
  String html = "<html><head><title>SmartMed</title>";
  html += "<meta name='viewport' content='width=device-width, initial-scale=1'>";
  html += "<style>body{font-family:Arial;padding:20px;background:#1a1a2e;color:white;}";
  html += ".btn{background:#4CAF50;color:white;padding:15px 30px;border:none;margin:10px;font-size:18px;border-radius:8px;cursor:pointer;}";
  html += ".btn2{background:#764ba2;color:white;padding:15px 30px;border:none;margin:10px;font-size:18px;border-radius:8px;cursor:pointer;}";
  html += ".info{background:#16213e;padding:15px;margin:10px 0;border-radius:8px;}</style></head><body>";
  html += "<h1>SmartMed Device v3.1</h1>";
  html += "<div class='info'><b>Time:</b> " + getTimeString() + "<br>";
  html += "<b>Schedules:</b> " + String(scheduleCount) + "<br>";
  html += "<b>Slots:</b> 2 (Medicine 1 & Medicine 2)</div>";
  html += "<button class='btn' onclick=\"fetch('/api/dispense',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slot:1})}).then(()=>alert('Slot 1 Dispensed!'))\">Dispense Slot 1</button>";
  html += "<button class='btn2' onclick=\"fetch('/api/dispense',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slot:2})}).then(()=>alert('Slot 2 Dispensed!'))\">Dispense Slot 2</button>";
  html += "<button class='btn' onclick=\"fetch('/api/test',{method:'POST'})\">Test</button>";
  html += "</body></html>";
  server.send(200, "text/html", html);
}

void handleHealth() {
  server.send(200, "application/json", "{\"status\":\"ok\"}");
}

void handleStatus() {
  StaticJsonDocument<384> doc;
  doc["device"] = "SmartMed";
  doc["version"] = "3.1";
  doc["connected"] = true;
  doc["slots"] = 2;  // 2 medicine slots
  doc["state"] = alarmActive ? 1 : 0;  // 0=Idle, 1=Alarm
  doc["alarmActive"] = alarmActive;
  doc["medicineTaken"] = medicineTaken;
  doc["medicineTakenByTOF"] = medicineTakenByTOF;  // True if sensor detected pickup
  doc["time"] = getTimeString();
  doc["hour"] = currentHour;
  doc["minute"] = currentMinute;
  doc["second"] = currentSecond;
  doc["scheduleCount"] = scheduleCount;
  
  // TOF Sensor data
  doc["tofSensorReady"] = tofSensorReady;
  if (tofSensorReady) {
    doc["tofDistance"] = readTOFDistance();
  }
  
  String response;
  serializeJson(doc, response);
  server.send(200, "application/json", response);
}

void handleGetSchedules() {
  Serial.println("GET /api/schedules");
  StaticJsonDocument<2048> doc;
  JsonArray arr = doc.to<JsonArray>();
  
  for (int i = 0; i < scheduleCount; i++) {
    JsonObject obj = arr.createNestedObject();
    obj["id"] = schedules[i].id;
    obj["name"] = schedules[i].name;
    obj["hour"] = schedules[i].hour;
    obj["minute"] = schedules[i].minute;
    obj["enabled"] = schedules[i].enabled;
    obj["interval"] = schedules[i].interval;
    obj["slot"] = schedules[i].slot;
    obj["pillCount"] = 1;
  }
  
  String response;
  serializeJson(doc, response);
  Serial.printf("Returning %d schedules\n", scheduleCount);
  server.send(200, "application/json", response);
}

void handleAddSchedule() {
  Serial.println("POST /api/schedules");
  
  if (scheduleCount >= MAX_SCHEDULES) {
    server.send(400, "application/json", "{\"error\":\"Max schedules reached\"}");
    return;
  }
  
  if (!server.hasArg("plain")) {
    server.send(400, "application/json", "{\"error\":\"No body\"}");
    return;
  }
  
  String body = server.arg("plain");
  Serial.printf("Body: %s\n", body.c_str());
  
  StaticJsonDocument<256> doc;
  DeserializationError error = deserializeJson(doc, body);
  
  if (error) {
    Serial.printf("JSON error: %s\n", error.c_str());
    server.send(400, "application/json", "{\"error\":\"Invalid JSON\"}");
    return;
  }
  
  Schedule& s = schedules[scheduleCount];
  s.id = nextScheduleId++;
  
  const char* name = doc["name"] | "Medication";
  strncpy(s.name, name, 31);
  s.name[31] = '\0';
  
  s.hour = doc["hour"] | 8;
  s.minute = doc["minute"] | 0;
  s.enabled = true;
  s.interval = doc["interval"] | 0;
  s.slot = doc["slot"] | 1;  // Default to slot 1 if not specified
  s.lastDispensed = 0;
  s.dispensedToday = false;
  
  // Validate slot
  if (s.slot < 1 || s.slot > 2) s.slot = 1;
  
  scheduleCount++;
  saveSchedules();
  
  Serial.printf("Added: %s at %02d:%02d slot=%d (id=%d)\n", s.name, s.hour, s.minute, s.slot, s.id);
  buzz(100);
  
  StaticJsonDocument<128> response;
  response["success"] = true;
  response["id"] = s.id;
  
  String responseStr;
  serializeJson(response, responseStr);
  server.send(200, "application/json", responseStr);
}

void handleDeleteScheduleById(int id) {
  Serial.printf("DELETE schedule id=%d\n", id);
  
  int found = -1;
  for (int i = 0; i < scheduleCount; i++) {
    if (schedules[i].id == id) {
      found = i;
      break;
    }
  }
  
  if (found == -1) {
    server.send(404, "application/json", "{\"error\":\"Not found\"}");
    return;
  }
  
  for (int i = found; i < scheduleCount - 1; i++) {
    schedules[i] = schedules[i + 1];
  }
  scheduleCount--;
  saveSchedules();
  
  Serial.printf("Deleted schedule %d\n", id);
  server.send(200, "application/json", "{\"success\":true}");
}

void handleToggleScheduleById(int id) {
  Serial.printf("PATCH schedule id=%d\n", id);
  
  if (!server.hasArg("plain")) {
    server.send(400, "application/json", "{\"error\":\"No body\"}");
    return;
  }
  
  StaticJsonDocument<64> doc;
  deserializeJson(doc, server.arg("plain"));
  bool enabled = doc["enabled"] | true;
  
  for (int i = 0; i < scheduleCount; i++) {
    if (schedules[i].id == id) {
      schedules[i].enabled = enabled;
      saveSchedules();
      Serial.printf("Schedule %d: enabled=%d\n", id, enabled);
      server.send(200, "application/json", "{\"success\":true}");
      return;
    }
  }
  
  server.send(404, "application/json", "{\"error\":\"Not found\"}");
}

void handleClearSchedules() {
  Serial.println("DELETE /api/schedules (clear all)");
  scheduleCount = 0;
  saveSchedules();
  server.send(200, "application/json", "{\"success\":true}");
}

void handleDispense() {
  Serial.println(">>> MANUAL DISPENSE REQUEST <<<");
  
  // Parse slot from request body (default to slot 1)
  int slot = 1;
  if (server.hasArg("plain")) {
    StaticJsonDocument<128> doc;
    DeserializationError error = deserializeJson(doc, server.arg("plain"));
    if (!error) {
      slot = doc["slot"] | 1;
    }
  }
  
  // Also check query parameter
  if (server.hasArg("slot")) {
    slot = server.arg("slot").toInt();
  }
  
  // Validate slot
  if (slot < 1 || slot > 2) slot = 1;
  
  dispense(slot);
  
  StaticJsonDocument<128> responseDoc;
  responseDoc["success"] = true;
  responseDoc["slot"] = slot;
  String response;
  serializeJson(responseDoc, response);
  server.send(200, "application/json", response);
}

void handleTest() {
  Serial.println(">>> TEST <<<");
  buzzPattern(2, 100, 100);
  server.send(200, "application/json", "{\"success\":true}");
}

// Test alarm without dispensing
void handleTestAlarm() {
  Serial.println(">>> TEST ALARM (no dispense) <<<");
  
  // Get optional duration from query param, default to 5 seconds for test
  int testDuration = 5;
  if (server.hasArg("duration")) {
    testDuration = server.arg("duration").toInt();
    if (testDuration < 1) testDuration = 1;
    if (testDuration > 10) testDuration = 10;  // Max 10 seconds for test
  }
  
  // Get optional pattern from query param
  int testPattern = alarmPattern;  // Default to current pattern
  if (server.hasArg("pattern")) {
    testPattern = server.arg("pattern").toInt();
    if (testPattern < 0) testPattern = 0;
    if (testPattern > 3) testPattern = 3;
  }
  
  // Save current settings, use test settings temporarily
  int savedDuration = alarmDuration;
  int savedPattern = alarmPattern;
  alarmDuration = testDuration;
  alarmPattern = testPattern;
  
  server.send(200, "application/json", "{\"success\":true,\"message\":\"Test alarm started\"}");
  
  // Run the alarm (non-blocking response already sent)
  alarmWithDuration();
  
  // Restore original settings
  alarmDuration = savedDuration;
  alarmPattern = savedPattern;
}

// Get alarm settings
void handleGetAlarmSettings() {
  StaticJsonDocument<256> doc;
  doc["duration"] = alarmDuration;
  doc["pattern"] = alarmPattern;
  
  // Pattern names for UI
  JsonArray patterns = doc.createNestedArray("patterns");
  patterns.add("Standard");
  patterns.add("Gentle");
  patterns.add("Urgent");
  patterns.add("Melody");
  
  String response;
  serializeJson(doc, response);
  server.send(200, "application/json", response);
}

// Set alarm settings
void handleSetAlarmSettings() {
  if (!server.hasArg("plain")) {
    server.send(400, "application/json", "{\"error\":\"No body\"}");
    return;
  }
  
  String body = server.arg("plain");
  Serial.printf(">>> SET ALARM SETTINGS: %s\n", body.c_str());
  
  StaticJsonDocument<128> doc;
  deserializeJson(doc, body);
  
  if (doc.containsKey("duration")) {
    int newDuration = doc["duration"];
    if (newDuration >= 10 && newDuration <= 120) {
      alarmDuration = newDuration;
      Serial.printf("Alarm duration set to %d seconds\n", alarmDuration);
    }
  }
  
  if (doc.containsKey("pattern")) {
    int newPattern = doc["pattern"];
    if (newPattern >= 0 && newPattern <= 3) {
      alarmPattern = newPattern;
      Serial.printf("Alarm pattern set to %d\n", alarmPattern);
    }
  }
  
  // Save to flash
  saveAlarmSettings();
  
  // Play a preview of the selected pattern
  playAlarmPattern();
  
  server.send(200, "application/json", "{\"success\":true}");
}

// Save alarm settings to flash
void saveAlarmSettings() {
  preferences.begin("alarm", false);
  preferences.putInt("duration", alarmDuration);
  preferences.putInt("pattern", alarmPattern);
  preferences.end();
  Serial.println("Alarm settings saved to flash");
}

// Load alarm settings from flash
void loadAlarmSettings() {
  preferences.begin("alarm", true);
  alarmDuration = preferences.getInt("duration", 30);  // Default 30 seconds
  alarmPattern = preferences.getInt("pattern", 0);     // Default standard
  preferences.end();
  Serial.printf("Loaded alarm settings: duration=%d, pattern=%d\n", alarmDuration, alarmPattern);
}

// ============================================
// SERVO CALIBRATION SAVE/LOAD
// ============================================

void saveCalibration() {
  preferences.begin("servocal", false);
  preferences.putInt("s1_home", cal1.homeAngle);
  preferences.putInt("s1_disp", cal1.dispenseAngle);
  preferences.putInt("s1_hold", cal1.holdTime);
  preferences.putInt("s1_move", cal1.moveDelay);
  preferences.putInt("s1_jAngle", cal1.jiggleAngle);
  preferences.putInt("s1_jCount", cal1.jiggleCount);
  preferences.putInt("s1_jDelay", cal1.jiggleDelay);
  preferences.putInt("s2_home", cal2.homeAngle);
  preferences.putInt("s2_disp", cal2.dispenseAngle);
  preferences.putInt("s2_hold", cal2.holdTime);
  preferences.putInt("s2_move", cal2.moveDelay);
  preferences.putInt("s2_jAngle", cal2.jiggleAngle);
  preferences.putInt("s2_jCount", cal2.jiggleCount);
  preferences.putInt("s2_jDelay", cal2.jiggleDelay);
  preferences.end();
  Serial.println("Servo calibration saved to flash");
}

void loadCalibration() {
  preferences.begin("servocal", true);
  cal1.homeAngle = preferences.getInt("s1_home", 0);
  cal1.dispenseAngle = preferences.getInt("s1_disp", 180);
  cal1.holdTime = preferences.getInt("s1_hold", 500);
  cal1.moveDelay = preferences.getInt("s1_move", 500);
  cal1.jiggleAngle = preferences.getInt("s1_jAngle", 15);
  cal1.jiggleCount = preferences.getInt("s1_jCount", 5);
  cal1.jiggleDelay = preferences.getInt("s1_jDelay", 150);
  cal2.homeAngle = preferences.getInt("s2_home", 0);
  cal2.dispenseAngle = preferences.getInt("s2_disp", 180);
  cal2.holdTime = preferences.getInt("s2_hold", 500);
  cal2.moveDelay = preferences.getInt("s2_move", 500);
  cal2.jiggleAngle = preferences.getInt("s2_jAngle", 15);
  cal2.jiggleCount = preferences.getInt("s2_jCount", 5);
  cal2.jiggleDelay = preferences.getInt("s2_jDelay", 150);
  preferences.end();
  Serial.printf("Loaded servo calibration:\n");
  Serial.printf("  Slot 1: home=%d°, dispense=%d°, hold=%dms, move=%dms, jiggle=%d°x%d\n", 
                cal1.homeAngle, cal1.dispenseAngle, cal1.holdTime, cal1.moveDelay, cal1.jiggleAngle, cal1.jiggleCount);
  Serial.printf("  Slot 2: home=%d°, dispense=%d°, hold=%dms, move=%dms, jiggle=%d°x%d\n", 
                cal2.homeAngle, cal2.dispenseAngle, cal2.holdTime, cal2.moveDelay, cal2.jiggleAngle, cal2.jiggleCount);
}

// ============================================
// TOF CALIBRATION SAVE/LOAD
// ============================================

void saveTofCalibration() {
  preferences.begin("tofcal", false);
  preferences.putInt("bsMin", tofBuzzerStopMin);
  preferences.putInt("bsMax", tofBuzzerStopMax);
  preferences.putInt("dcMin", tofDrawerClosedMin);
  preferences.putInt("dcMax", tofDrawerClosedMax);
  preferences.putBool("configured", tofRangesConfigured);
  preferences.end();
  Serial.println("TOF calibration saved to flash");
  Serial.printf("  Buzzer stop: %d-%d mm, Drawer closed: %d-%d mm, Configured: %s\n",
                tofBuzzerStopMin, tofBuzzerStopMax, tofDrawerClosedMin, tofDrawerClosedMax,
                tofRangesConfigured ? "YES" : "NO");
}

void loadTofCalibration() {
  preferences.begin("tofcal", true);
  tofBuzzerStopMin = preferences.getInt("bsMin", 116);
  tofBuzzerStopMax = preferences.getInt("bsMax", 120);
  tofDrawerClosedMin = preferences.getInt("dcMin", 102);
  tofDrawerClosedMax = preferences.getInt("dcMax", 107);
  tofRangesConfigured = preferences.getBool("configured", false);
  preferences.end();
  Serial.printf("Loaded TOF calibration: buzzerStop=%d-%d mm, drawerClosed=%d-%d mm, configured=%s\n",
                tofBuzzerStopMin, tofBuzzerStopMax, tofDrawerClosedMin, tofDrawerClosedMax,
                tofRangesConfigured ? "YES" : "NO");
}

// ============================================
// TOF CALIBRATION API HANDLERS
// ============================================

// GET /api/tof/calibration - Return current TOF ranges and live reading
void handleGetTofCalibration() {
  Serial.println(">>> GET TOF CALIBRATION");
  
  StaticJsonDocument<512> doc;
  doc["buzzerStopMin"] = tofBuzzerStopMin;
  doc["buzzerStopMax"] = tofBuzzerStopMax;
  doc["drawerClosedMin"] = tofDrawerClosedMin;
  doc["drawerClosedMax"] = tofDrawerClosedMax;
  doc["configured"] = tofRangesConfigured;
  doc["sensorReady"] = tofSensorReady;
  
  if (tofSensorReady) {
    int distance = readTOFDistance();
    doc["currentDistance"] = distance;
    doc["autoBaseline"] = tofBaselineDistance;
    doc["autoCalibrated"] = tofCalibrated;
    
    // Determine current state
    if (distance >= tofDrawerClosedMin && distance <= tofDrawerClosedMax) {
      doc["currentState"] = "drawer_closed";
    } else if (distance >= tofBuzzerStopMin && distance <= tofBuzzerStopMax) {
      doc["currentState"] = "buzzer_stop";
    } else {
      doc["currentState"] = "unknown";
    }
  } else {
    doc["currentDistance"] = -1;
    doc["currentState"] = "sensor_offline";
  }
  
  String response;
  serializeJson(doc, response);
  server.send(200, "application/json", response);
}

// POST /api/tof/calibration - Set TOF ranges
void handleSetTofCalibration() {
  if (!server.hasArg("plain")) {
    server.send(400, "application/json", "{\"error\":\"No body\"}");
    return;
  }
  
  String body = server.arg("plain");
  Serial.printf(">>> SET TOF CALIBRATION: %s\n", body.c_str());
  
  StaticJsonDocument<256> doc;
  DeserializationError error = deserializeJson(doc, body);
  if (error) {
    Serial.printf("JSON parse error: %s\n", error.c_str());
    server.send(400, "application/json", "{\"error\":\"Invalid JSON\"}");
    return;
  }
  
  if (doc.containsKey("buzzerStopMin")) {
    int val = doc["buzzerStopMin"];
    if (val >= 0 && val <= 500) {
      tofBuzzerStopMin = val;
      Serial.printf("TOF buzzerStopMin set to %d mm\n", tofBuzzerStopMin);
    }
  }
  if (doc.containsKey("buzzerStopMax")) {
    int val = doc["buzzerStopMax"];
    if (val >= 0 && val <= 500) {
      tofBuzzerStopMax = val;
      Serial.printf("TOF buzzerStopMax set to %d mm\n", tofBuzzerStopMax);
    }
  }
  if (doc.containsKey("drawerClosedMin")) {
    int val = doc["drawerClosedMin"];
    if (val >= 0 && val <= 500) {
      tofDrawerClosedMin = val;
      Serial.printf("TOF drawerClosedMin set to %d mm\n", tofDrawerClosedMin);
    }
  }
  if (doc.containsKey("drawerClosedMax")) {
    int val = doc["drawerClosedMax"];
    if (val >= 0 && val <= 500) {
      tofDrawerClosedMax = val;
      Serial.printf("TOF drawerClosedMax set to %d mm\n", tofDrawerClosedMax);
    }
  }
  
  // Mark as user-configured
  tofRangesConfigured = true;
  
  // Save to flash
  saveTofCalibration();
  delay(50);  // Let flash finish
  
  // Send confirmation with current values
  StaticJsonDocument<256> resp;
  resp["success"] = true;
  resp["buzzerStopMin"] = tofBuzzerStopMin;
  resp["buzzerStopMax"] = tofBuzzerStopMax;
  resp["drawerClosedMin"] = tofDrawerClosedMin;
  resp["drawerClosedMax"] = tofDrawerClosedMax;
  resp["configured"] = tofRangesConfigured;
  
  String response;
  serializeJson(resp, response);
  server.send(200, "application/json", response);
}

// GET /api/tof/reading - Quick live distance reading
void handleGetTofReading() {
  StaticJsonDocument<128> doc;
  doc["sensorReady"] = tofSensorReady;
  
  if (tofSensorReady) {
    int distance = readTOFDistance();
    doc["distance"] = distance;
    
    if (distance >= tofDrawerClosedMin && distance <= tofDrawerClosedMax) {
      doc["state"] = "drawer_closed";
    } else if (distance >= tofBuzzerStopMin && distance <= tofBuzzerStopMax) {
      doc["state"] = "buzzer_stop";
    } else {
      doc["state"] = "other";
    }
  } else {
    doc["distance"] = -1;
    doc["state"] = "offline";
  }
  
  String response;
  serializeJson(doc, response);
  server.send(200, "application/json", response);
}

// ============================================
// SERVO CALIBRATION API HANDLERS
// ============================================

// GET /api/calibration - Return current calibration settings
void handleGetCalibration() {
  StaticJsonDocument<768> doc;
  
  JsonObject slot1 = doc.createNestedObject("slot1");
  slot1["homeAngle"] = cal1.homeAngle;
  slot1["dispenseAngle"] = cal1.dispenseAngle;
  slot1["holdTime"] = cal1.holdTime;
  slot1["moveDelay"] = cal1.moveDelay;
  slot1["jiggleAngle"] = cal1.jiggleAngle;
  slot1["jiggleCount"] = cal1.jiggleCount;
  slot1["jiggleDelay"] = cal1.jiggleDelay;
  
  JsonObject slot2 = doc.createNestedObject("slot2");
  slot2["homeAngle"] = cal2.homeAngle;
  slot2["dispenseAngle"] = cal2.dispenseAngle;
  slot2["holdTime"] = cal2.holdTime;
  slot2["moveDelay"] = cal2.moveDelay;
  slot2["jiggleAngle"] = cal2.jiggleAngle;
  slot2["jiggleCount"] = cal2.jiggleCount;
  slot2["jiggleDelay"] = cal2.jiggleDelay;
  
  // Servo & disk info for reference
  doc["servoType"] = "180-degree";
  doc["dispenseSequence"] = "Home->0->180->Home";
  doc["maxAngle"] = 180;
  
  String response;
  serializeJson(doc, response);
  server.send(200, "application/json", response);
}

// POST /api/calibration - Update calibration settings
void handleSetCalibration() {
  if (!server.hasArg("plain")) {
    server.send(400, "application/json", "{\"error\":\"No body\"}");
    return;
  }
  
  String body = server.arg("plain");
  Serial.printf(">>> SET CALIBRATION: %s\n", body.c_str());
  
  StaticJsonDocument<768> doc;
  DeserializationError jsonErr = deserializeJson(doc, body);
  
  if (jsonErr) {
    Serial.printf("JSON parse error: %s\n", jsonErr.c_str());
    server.send(400, "application/json", "{\"error\":\"Invalid JSON\"}");
    return;
  }
  
  // Update slot 1 if provided
  if (doc.containsKey("slot1")) {
    JsonObject s1 = doc["slot1"];
    if (s1.containsKey("homeAngle")) {
      int v = s1["homeAngle"]; cal1.homeAngle = constrain(v, 0, 180);
    }
    if (s1.containsKey("dispenseAngle")) {
      int v = s1["dispenseAngle"]; cal1.dispenseAngle = constrain(v, 0, 180);
    }
    if (s1.containsKey("holdTime")) {
      int v = s1["holdTime"]; cal1.holdTime = constrain(v, 50, 5000);
    }
    if (s1.containsKey("moveDelay")) {
      int v = s1["moveDelay"]; cal1.moveDelay = constrain(v, 50, 5000);
    }
    if (s1.containsKey("jiggleAngle")) {
      int v = s1["jiggleAngle"]; cal1.jiggleAngle = constrain(v, 0, 45);
    }
    if (s1.containsKey("jiggleCount")) {
      int v = s1["jiggleCount"]; cal1.jiggleCount = constrain(v, 0, 20);
    }
    if (s1.containsKey("jiggleDelay")) {
      int v = s1["jiggleDelay"]; cal1.jiggleDelay = constrain(v, 50, 1000);
    }
  }
  
  // Update slot 2 if provided
  if (doc.containsKey("slot2")) {
    JsonObject s2 = doc["slot2"];
    if (s2.containsKey("homeAngle")) {
      int v = s2["homeAngle"]; cal2.homeAngle = constrain(v, 0, 180);
    }
    if (s2.containsKey("dispenseAngle")) {
      int v = s2["dispenseAngle"]; cal2.dispenseAngle = constrain(v, 0, 180);
    }
    if (s2.containsKey("holdTime")) {
      int v = s2["holdTime"]; cal2.holdTime = constrain(v, 50, 5000);
    }
    if (s2.containsKey("moveDelay")) {
      int v = s2["moveDelay"]; cal2.moveDelay = constrain(v, 50, 5000);
    }
    if (s2.containsKey("jiggleAngle")) {
      int v = s2["jiggleAngle"]; cal2.jiggleAngle = constrain(v, 0, 45);
    }
    if (s2.containsKey("jiggleCount")) {
      int v = s2["jiggleCount"]; cal2.jiggleCount = constrain(v, 0, 20);
    }
    if (s2.containsKey("jiggleDelay")) {
      int v = s2["jiggleDelay"]; cal2.jiggleDelay = constrain(v, 50, 1000);
    }
  }
  
  saveCalibration();
  
  // Small delay to let flash write complete before responding
  delay(50);
  
  // Return actual saved values for verification
  StaticJsonDocument<768> responseDoc;
  responseDoc["success"] = true;
  
  JsonObject r1 = responseDoc.createNestedObject("slot1");
  r1["homeAngle"] = cal1.homeAngle;
  r1["dispenseAngle"] = cal1.dispenseAngle;
  r1["holdTime"] = cal1.holdTime;
  r1["moveDelay"] = cal1.moveDelay;
  r1["jiggleAngle"] = cal1.jiggleAngle;
  r1["jiggleCount"] = cal1.jiggleCount;
  r1["jiggleDelay"] = cal1.jiggleDelay;
  
  JsonObject r2 = responseDoc.createNestedObject("slot2");
  r2["homeAngle"] = cal2.homeAngle;
  r2["dispenseAngle"] = cal2.dispenseAngle;
  r2["holdTime"] = cal2.holdTime;
  r2["moveDelay"] = cal2.moveDelay;
  r2["jiggleAngle"] = cal2.jiggleAngle;
  r2["jiggleCount"] = cal2.jiggleCount;
  r2["jiggleDelay"] = cal2.jiggleDelay;
  
  String response;
  serializeJson(responseDoc, response);
  server.send(200, "application/json", response);
}

// POST /api/calibration/test - Test dispense cycle with optional override angles
void handleTestRotate() {
  int slot = 1;
  int overrideHome = -1;
  int overrideDispense = -1;
  int overrideHold = -1;
  int overrideMove = -1;
  
  if (server.hasArg("plain")) {
    StaticJsonDocument<256> doc;
    deserializeJson(doc, server.arg("plain"));
    slot = doc["slot"] | 1;
    overrideHome = doc["homeAngle"] | -1;
    overrideDispense = doc["dispenseAngle"] | -1;
    overrideHold = doc["holdTime"] | -1;
    overrideMove = doc["moveDelay"] | -1;
  }
  
  if (server.hasArg("slot")) slot = server.arg("slot").toInt();
  if (slot < 1 || slot > 2) slot = 1;
  
  Servo* targetServo = (slot == 1) ? &servo1 : &servo2;
  int targetPin = (slot == 1) ? SERVO1_PIN : SERVO2_PIN;
  ServoCalibration& cal = (slot == 1) ? cal1 : cal2;
  
  // Use override values if provided, otherwise use calibration
  int useHome = (overrideHome >= 0) ? constrain(overrideHome, 0, 180) : cal.homeAngle;
  int useDispense = (overrideDispense >= 0) ? constrain(overrideDispense, 0, 180) : cal.dispenseAngle;
  int useHold = (overrideHold >= 0) ? constrain(overrideHold, 50, 5000) : cal.holdTime;
  int useMove = (overrideMove >= 0) ? constrain(overrideMove, 50, 5000) : cal.moveDelay;
  
  Serial.printf(">>> TEST ROTATE slot=%d home=%d° hold=%dms move=%dms jiggle=%d°x%d <<<\n", 
                slot, useHome, useHold, useMove, cal.jiggleAngle, cal.jiggleCount);
  Serial.printf("  Sequence: Home(%d°) -> 0° -> 180° (hold %dms) -> Home(%d°)\n", useHome, useHold, useHome);
  
  targetServo->attach(targetPin);
  delay(50);
  
  // Step 1: Go to home angle
  targetServo->write(useHome);
  delay(useMove);
  
  // Jiggle to seat pill before dispensing
  if (cal.jiggleCount > 0 && cal.jiggleAngle > 0) {
    for (int j = 0; j < cal.jiggleCount; j++) {
      targetServo->write(cal.jiggleAngle);
      delay(cal.jiggleDelay);
      targetServo->write(useHome);
      delay(cal.jiggleDelay);
    }
  }
  
  // Step 2: Rotate to 0°
  targetServo->write(0);
  delay(useMove);
  
  // Step 3: Full 180° rotation
  targetServo->write(180);
  delay(useMove);
  
  // Step 4: Hold at 180° for pill to fall
  delay(useHold);
  
  // Step 5: Return to home
  targetServo->write(useHome);
  delay(useMove);
  
  delay(50);
  targetServo->detach();
  
  buzz(100);
  
  StaticJsonDocument<256> responseDoc;
  responseDoc["success"] = true;
  responseDoc["slot"] = slot;
  responseDoc["homeAngle"] = useHome;
  responseDoc["dispenseAngle"] = useDispense;
  responseDoc["holdTime"] = useHold;
  responseDoc["moveDelay"] = useMove;
  String response;
  serializeJson(responseDoc, response);
  server.send(200, "application/json", response);
}

// POST /api/calibration/nudge - Move servo to a specific angle for testing
void handleNudge() {
  int slot = 1;
  int angle = 90;  // Default to center
  int holdMs = 1000;  // How long to hold at that angle
  
  if (server.hasArg("plain")) {
    StaticJsonDocument<128> doc;
    deserializeJson(doc, server.arg("plain"));
    slot = doc["slot"] | 1;
    angle = doc["angle"] | 90;
    holdMs = doc["holdMs"] | 1000;
  }
  
  if (slot < 1 || slot > 2) slot = 1;
  angle = constrain(angle, 0, 180);
  holdMs = constrain(holdMs, 100, 5000);
  
  Servo* targetServo = (slot == 1) ? &servo1 : &servo2;
  int targetPin = (slot == 1) ? SERVO1_PIN : SERVO2_PIN;
  ServoCalibration& cal = (slot == 1) ? cal1 : cal2;
  
  Serial.printf(">>> NUDGE slot=%d angle=%d° hold=%dms <<<\n", 
                slot, angle, holdMs);
  
  targetServo->attach(targetPin);
  delay(50);
  targetServo->write(angle);
  delay(holdMs);
  
  // Return to home after nudge
  targetServo->write(cal.homeAngle);
  delay(500);
  targetServo->detach();
  
  StaticJsonDocument<128> responseDoc;
  responseDoc["success"] = true;
  responseDoc["slot"] = slot;
  responseDoc["angle"] = angle;
  responseDoc["holdMs"] = holdMs;
  String response;
  serializeJson(responseDoc, response);
  server.send(200, "application/json", response);
}

void handleSetTime() {
  Serial.println(">>> TIME SYNC REQUEST <<<");
  if (!server.hasArg("plain")) {
    server.send(400, "application/json", "{\"error\":\"No body\"}");
    return;
  }
  
  String body = server.arg("plain");
  Serial.printf("Body: %s\n", body.c_str());
  
  StaticJsonDocument<128> doc;  // Increased size for second field
  deserializeJson(doc, body);
  
  int newHour = doc["hour"] | -1;
  int newMinute = doc["minute"] | -1;
  int newSecond = doc["second"] | 0;  // Default to 0 if not provided
  
  Serial.printf("Parsed: hour=%d, minute=%d, second=%d\n", newHour, newMinute, newSecond);
  
  if (newHour >= 0 && newHour < 24) currentHour = newHour;
  if (newMinute >= 0 && newMinute < 60) currentMinute = newMinute;
  if (newSecond >= 0 && newSecond < 60) currentSecond = newSecond;
  lastSecondUpdate = millis();
  
  // Reset dispensed flags when time is synced
  for (int i = 0; i < scheduleCount; i++) {
    schedules[i].dispensedToday = false;
  }
  
  Serial.printf(">>> TIME SET TO: %02d:%02d:%02d <<<\n", currentHour, currentMinute, currentSecond);
  buzz(50); // Short beep to confirm time sync
  server.send(200, "application/json", "{\"success\":true}");
}

// ============================================
// TOF SENSOR API
// ============================================

void handleGetSensor() {
  Serial.println(">>> GET SENSOR DATA");
  
  StaticJsonDocument<256> doc;
  
  doc["sensorReady"] = tofSensorReady;
  
  if (tofSensorReady) {
    int distance = readTOFDistance();
    doc["distance"] = distance;           // Raw distance in mm
    doc["distanceCm"] = distance / 10.0;  // Distance in cm
    doc["lastDistance"] = lastDistance;
    
    // Estimate medicine level (assuming max container depth of 100mm)
    int maxDepth = 100;  // Adjust based on your container
    int level = getMedicineLevel(maxDepth);
    doc["medicineLevel"] = level;         // 0-100%
    
    // Status based on distance
    if (distance < 30) {
      doc["status"] = "full";
    } else if (distance < 60) {
      doc["status"] = "medium";
    } else if (distance < 90) {
      doc["status"] = "low";
    } else {
      doc["status"] = "empty";
    }
  } else {
    doc["error"] = "Sensor not connected";
    doc["hint"] = "Check wiring: SDA=GPIO21, SCL=GPIO22, VCC=3.3V, GND=GND";
    doc["distance"] = -1;
    doc["medicineLevel"] = -1;
    doc["status"] = "unknown";
    doc["autoRetries"] = tofRetryCount;
    doc["maxRetries"] = TOF_MAX_AUTO_RETRIES;
  }
  
  String response;
  serializeJson(doc, response);
  server.send(200, "application/json", response);
}

void handleReinitSensor() {
  Serial.println(">>> MANUAL TOF SENSOR RE-INIT REQUESTED");
  
  StaticJsonDocument<256> doc;
  
  if (tofSensorReady) {
    doc["success"] = true;
    doc["message"] = "Sensor already working";
    doc["sensorReady"] = true;
    int distance = readTOFDistance();
    doc["distance"] = distance;
  } else {
    // Try to re-init
    bool success = tryInitTOF();
    doc["success"] = success;
    doc["sensorReady"] = success;
    
    if (success) {
      doc["message"] = "Sensor re-initialized successfully!";
      int distance = readTOFDistance();
      doc["distance"] = distance;
      // Also run calibration
      calibrateTOFSensor();
      doc["calibrated"] = tofCalibrated;
      doc["baseline"] = tofBaselineDistance;
    } else {
      doc["message"] = "Sensor still not detected. Check wiring: SDA=GPIO21, SCL=GPIO22, VCC=3.3V, GND=GND";
      doc["distance"] = -1;
    }
  }
  
  String response;
  serializeJson(doc, response);
  server.send(200, "application/json", response);
}

void handleNotFound() {
  String uri = server.uri();
  String method = (server.method() == HTTP_DELETE) ? "DELETE" : 
                  (server.method() == HTTP_PATCH) ? "PATCH" : "OTHER";
  
  Serial.printf("NotFound: %s %s\n", method.c_str(), uri.c_str());
  
  // Handle /api/schedules/{id}
  if (uri.startsWith("/api/schedules/")) {
    int id = uri.substring(15).toInt();
    if (id > 0) {
      if (server.method() == HTTP_DELETE) {
        handleDeleteScheduleById(id);
        return;
      } else if (server.method() == HTTP_PATCH) {
        handleToggleScheduleById(id);
        return;
      }
    }
  }
  
  server.send(404, "application/json", "{\"error\":\"Not found\"}");
}

// ============================================
// INIT & LOOP
// ============================================

void initHTTPServer() {
  server.enableCORS(true);
  
  server.on("/", HTTP_GET, handleRoot);
  server.on("/api/health", HTTP_GET, handleHealth);
  server.on("/api/status", HTTP_GET, handleStatus);
  server.on("/api/schedules", HTTP_GET, handleGetSchedules);
  server.on("/api/schedules", HTTP_POST, handleAddSchedule);
  server.on("/api/schedules", HTTP_DELETE, handleClearSchedules);
  server.on("/api/dispense", HTTP_POST, handleDispense);
  server.on("/api/dispense", HTTP_GET, handleDispense);
  server.on("/api/test", HTTP_POST, handleTest);
  server.on("/api/test", HTTP_GET, handleTest);
  server.on("/api/time", HTTP_POST, handleSetTime);
  
  // Alarm settings endpoints
  server.on("/api/alarm/settings", HTTP_GET, handleGetAlarmSettings);
  server.on("/api/alarm/settings", HTTP_POST, handleSetAlarmSettings);
  server.on("/api/alarm/test", HTTP_POST, handleTestAlarm);
  server.on("/api/alarm/test", HTTP_GET, handleTestAlarm);
  
  // TOF Sensor endpoints
  server.on("/api/sensor", HTTP_GET, handleGetSensor);
  server.on("/api/sensor/reinit", HTTP_POST, handleReinitSensor);
  server.on("/api/sensor/reinit", HTTP_GET, handleReinitSensor);
  
  // TOF Calibration endpoints
  server.on("/api/tof/calibration", HTTP_GET, handleGetTofCalibration);
  server.on("/api/tof/calibration", HTTP_POST, handleSetTofCalibration);
  server.on("/api/tof/reading", HTTP_GET, handleGetTofReading);
  
  // Servo calibration endpoints
  server.on("/api/calibration", HTTP_GET, handleGetCalibration);
  server.on("/api/calibration", HTTP_POST, handleSetCalibration);
  server.on("/api/calibration/test", HTTP_POST, handleTestRotate);
  server.on("/api/calibration/test", HTTP_GET, handleTestRotate);
  server.on("/api/calibration/nudge", HTTP_POST, handleNudge);
  
  server.onNotFound(handleNotFound);
  server.begin();
  Serial.println("HTTP server started");
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  
  Serial.println("\n==========================================");
  Serial.println("   SMARTMED DISPENSER v3.1");
  Serial.println("   Dual 180° Servo - 2 Medicine Slots");
  Serial.println("   With Auto-Calibrating TOF Sensor");
  Serial.println("==========================================\n");
  
  buzz(500);
  
  // Initialize TOF sensor
  initTOFSensor();
  
  // Auto-calibrate TOF sensor (takes 4 readings to establish baseline)
  calibrateTOFSensor();
  
  // Initialize both 180° standard position servos
  // Do NOT keep servos attached - detached = no PWM signal = no jitter
  // Servos will be attached only when dispensing, then immediately detached
  pinMode(SERVO1_PIN, OUTPUT);
  digitalWrite(SERVO1_PIN, LOW);  // Ensure no signal
  pinMode(SERVO2_PIN, OUTPUT);
  digitalWrite(SERVO2_PIN, LOW);  // Ensure no signal
  Serial.println("Both servos ready (180° standard position, detached until needed)");
  Serial.printf("  Servo 1 (Slot 1 / Medicine 1): GPIO %d\n", SERVO1_PIN);
  Serial.printf("  Servo 2 (Slot 2 / Medicine 2): GPIO %d\n", SERVO2_PIN);

  
  loadSchedules();
  loadAlarmSettings();
  loadCalibration();
  loadTofCalibration();
  
  WiFi.mode(WIFI_AP);
  WiFi.softAP(AP_SSID, AP_PASSWORD);
  Serial.println("WiFi AP ready");
  
  initHTTPServer();
  
  lastSecondUpdate = millis();
  
  Serial.println("\n==========================================");
  Serial.printf("WiFi: %s / %s\n", AP_SSID, AP_PASSWORD);
  Serial.print("IP: ");
  Serial.println(WiFi.softAPIP());
  Serial.printf("Time: %02d:%02d\n", currentHour, currentMinute);
  Serial.printf("Schedules: %d\n", scheduleCount);
  Serial.println("Slots: 2 (Medicine 1 & Medicine 2)");
  Serial.println("==========================================\n");
  
  buzzPattern(3, 100, 100);
}

void loop() {
  server.handleClient();
  updateTime();
  
  static unsigned long lastCheck = 0;
  if (millis() - lastCheck >= 1000) {
    lastCheck = millis();
    checkSchedules();
  }
  
  // Auto-retry TOF sensor if it failed at boot
  if (!tofSensorReady && tofRetryCount < TOF_MAX_AUTO_RETRIES) {
    if (millis() - lastTOFRetry >= TOF_RETRY_INTERVAL) {
      lastTOFRetry = millis();
      tofRetryCount++;
      Serial.printf("TOF auto-retry %d/%d... ", tofRetryCount, TOF_MAX_AUTO_RETRIES);
      if (tryInitTOF()) {
        Serial.println("SUCCESS!");
        calibrateTOFSensor();
      } else {
        Serial.println("failed");
      }
    }
  }
  
  static int lastClients = -1;
  int clients = WiFi.softAPgetStationNum();
  if (clients != lastClients) {
    Serial.printf("Clients: %d\n", clients);
    if (clients > 0) {
      buzz(50);
    } else if (lastClients > 0) {
      // Client just disconnected - immediately show time status
      Serial.println("\n[APP DISCONNECTED] Continuing standalone mode...");
      Serial.printf("[CHECK] Time=%02d:%02d:%02d, Schedules=%d\n", currentHour, currentMinute, currentSecond, scheduleCount);
      for (int i = 0; i < scheduleCount; i++) {
        Serial.printf("  [%d] %s @ %02d:%02d slot=%d enabled=%d\n", 
                      schedules[i].id, schedules[i].name, 
                      schedules[i].hour, schedules[i].minute,
                      schedules[i].slot, schedules[i].enabled);
      }
    }
    lastClients = clients;
  }
  
  delay(10);
}
