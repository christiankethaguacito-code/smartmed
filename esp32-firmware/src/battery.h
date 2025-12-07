#ifndef BATTERY_H
#define BATTERY_H

#include <Arduino.h>
#include "config.h"

// Battery voltage divider calibration
// Adjust these based on your voltage divider circuit
#define VOLTAGE_DIVIDER_RATIO 2.0  // Example: 10k/10k resistor divider
#define ADC_REFERENCE_VOLTAGE 3.3
#define ADC_RESOLUTION 4095.0
#define BATTERY_MAX_VOLTAGE 4.2    // Li-ion full charge
#define BATTERY_MIN_VOLTAGE 3.0    // Li-ion cutoff

float lastBatteryVoltage = 0;
int lastBatteryPercentage = 100;

void initBattery() {
  pinMode(BATTERY_PIN, INPUT);
  checkBatteryLevel();
  Serial.println("Battery monitoring initialized");
}

float getBatteryVoltage() {
  int rawValue = analogRead(BATTERY_PIN);
  float voltage = (rawValue / ADC_RESOLUTION) * ADC_REFERENCE_VOLTAGE * VOLTAGE_DIVIDER_RATIO;
  
  // Simple moving average filter
  lastBatteryVoltage = (lastBatteryVoltage * 0.9) + (voltage * 0.1);
  
  return lastBatteryVoltage;
}

int getBatteryPercentage() {
  float voltage = getBatteryVoltage();
  
  // Convert voltage to percentage
  float percentage = ((voltage - BATTERY_MIN_VOLTAGE) / (BATTERY_MAX_VOLTAGE - BATTERY_MIN_VOLTAGE)) * 100.0;
  
  // Clamp between 0 and 100
  if (percentage > 100) percentage = 100;
  if (percentage < 0) percentage = 0;
  
  lastBatteryPercentage = (int)percentage;
  
  return lastBatteryPercentage;
}

void checkBatteryLevel() {
  int percentage = getBatteryPercentage();
  float voltage = getBatteryVoltage();
  
  Serial.print("Battery: ");
  Serial.print(percentage);
  Serial.print("% (");
  Serial.print(voltage, 2);
  Serial.println("V)");
  
  if (percentage < BATTERY_CRITICAL) {
    Serial.println("WARNING: Critical battery level!");
    // Could trigger LED warning or notification to app
  } else if (percentage < BATTERY_LOW_THRESHOLD) {
    Serial.println("Low battery warning");
  }
}

#endif
