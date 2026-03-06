#ifndef DISPENSING_H
#define DISPENSING_H

#include <Arduino.h>
#include "config.h"

extern Servo pillServo;
extern DispenserState deviceState;
extern bool alarmActive;
extern int currentSlot;
extern Preferences preferences;

// Schedule management
MedicationSchedule schedules[MAX_SCHEDULES];
int scheduleCount = 0;

// Function declarations
void checkMedicationSchedule();
void handleDispensingStateMachine();
void handleAlarm();
void dispensePill();
void triggerManualDispense();
void loadSchedules();
void saveSchedules();
void addSchedule(int hour, int minute, int interval, const char* name);
void clearSchedules();
void rotateToNextSlot();

// Check if it's time to dispense medication
void checkMedicationSchedule() {
  if (deviceState != IDLE || alarmActive) {
    return; // Already dispensing or alarm active
  }
  
  // Get current time (using millis-based tracking or RTC)
  // For now, using system time - in production, sync with NTP or use RTC
  time_t now;
  struct tm timeinfo;
  time(&now);
  localtime_r(&now, &timeinfo);
  
  int currentHour = timeinfo.tm_hour;
  int currentMinute = timeinfo.tm_min;
  
  // Check each schedule
  for (int i = 0; i < scheduleCount; i++) {
    if (!schedules[i].enabled) continue;
    
    if (schedules[i].hour == currentHour && schedules[i].minute == currentMinute) {
      // Check if we haven't dispensed in the last minute
      unsigned long timeSinceLastDispense = millis() - schedules[i].lastDispensed;
      if (timeSinceLastDispense < 60000) continue; // Skip if dispensed less than 1 min ago
      
      // Trigger alarm
      Serial.println("Medication time! Schedule: " + String(schedules[i].name));
      deviceState = ALARM_RINGING;
      alarmActive = true;
      schedules[i].lastDispensed = millis();
      break;
    }
  }
}

// State machine for dispensing process (Simplified - No sensors)
void handleDispensingStateMachine() {
  static unsigned long stateStartTime = 0;
  
  switch (deviceState) {
    case IDLE:
      // Nothing to do
      break;
      
    case ALARM_RINGING:
      // Alarm is ringing
      digitalWrite(LED_PIN, HIGH);
      
      // Auto-dispense after alarm duration or wait for manual trigger via app
      if (millis() - stateStartTime > ALARM_DURATION) {
        Serial.println("Alarm timeout - auto dispensing...");
        deviceState = DISPENSING;
      }
      break;
      
    case DISPENSING:
      // Dispense the pill
      dispensePill();
      deviceState = DISPENSED;
      stateStartTime = millis();
      Serial.println("Pill dispensed! Please take medication.");
      break;
      
    case DISPENSED:
      // Keep LED on for 5 seconds after dispensing
      if (millis() - stateStartTime > 5000) {
        Serial.println("Dispensing cycle complete");
        alarmActive = false;
        digitalWrite(BUZZER_PIN, LOW);
        digitalWrite(LED_PIN, LOW);
        deviceState = IDLE;
      }
      break;
      
    case ERROR_STATE:
      // Handle error - reset after timeout
      if (millis() - stateStartTime > 10000) {
        Serial.println("Resetting from error state");
        deviceState = IDLE;
        alarmActive = false;
        digitalWrite(BUZZER_PIN, LOW);
        digitalWrite(LED_PIN, LOW);
      }
      break;
  }
}

// Handle alarm beeping
void handleAlarm() {
  static unsigned long lastBeep = 0;
  static bool beepState = false;
  
  if (millis() - lastBeep > ALARM_INTERVAL) {
    beepState = !beepState;
    digitalWrite(BUZZER_PIN, beepState ? HIGH : LOW);
    lastBeep = millis();
  }
}

// Dispense pill by rotating servo
void dispensePill() {
  rotateToNextSlot();
  delay(SERVO_MOVE_DELAY);
}

// Rotate disk to next slot
void rotateToNextSlot() {
  currentSlot = (currentSlot + 1) % SLOTS_COUNT;
  int targetAngle = currentSlot * DISPENSE_POSITION;
  
  Serial.print("Rotating to slot ");
  Serial.print(currentSlot);
  Serial.print(" (");
  Serial.print(targetAngle);
  Serial.println("°)");
  
  pillServo.write(targetAngle);
}

// Manual dispense trigger (called via app/button)
void triggerManualDispense() {
  if (deviceState == ALARM_RINGING || deviceState == IDLE) {
    Serial.println("Manual dispense triggered");
    deviceState = DISPENSING;
    alarmActive = false;
  }
}

// Load schedules from EEPROM
void loadSchedules() {
  scheduleCount = preferences.getInt("schedCount", 0);
  if (scheduleCount > MAX_SCHEDULES) scheduleCount = 0;
  
  for (int i = 0; i < scheduleCount; i++) {
    String key = "sched" + String(i);
    size_t len = preferences.getBytes(key.c_str(), &schedules[i], sizeof(MedicationSchedule));
    if (len != sizeof(MedicationSchedule)) {
      schedules[i].enabled = false;
    }
  }
  
  Serial.println("Loaded " + String(scheduleCount) + " schedules");
}

// Save schedules to EEPROM
void saveSchedules() {
  preferences.putInt("schedCount", scheduleCount);
  
  for (int i = 0; i < scheduleCount; i++) {
    String key = "sched" + String(i);
    preferences.putBytes(key.c_str(), &schedules[i], sizeof(MedicationSchedule));
  }
  
  Serial.println("Saved " + String(scheduleCount) + " schedules");
}

// Add a new schedule
void addSchedule(int hour, int minute, int interval, const char* name) {
  if (scheduleCount >= MAX_SCHEDULES) {
    Serial.println("Maximum schedules reached!");
    return;
  }
  
  schedules[scheduleCount].enabled = true;
  schedules[scheduleCount].hour = hour;
  schedules[scheduleCount].minute = minute;
  schedules[scheduleCount].intervalHours = interval;
  schedules[scheduleCount].lastDispensed = 0;
  strncpy(schedules[scheduleCount].name, name, 31);
  schedules[scheduleCount].name[31] = '\0';
  
  scheduleCount++;
  saveSchedules();
  
  Serial.println("Schedule added: " + String(name));
}

// Clear all schedules
void clearSchedules() {
  scheduleCount = 0;
  preferences.putInt("schedCount", 0);
  Serial.println("All schedules cleared");
}

#endif
