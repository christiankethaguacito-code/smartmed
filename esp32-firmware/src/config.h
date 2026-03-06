#ifndef CONFIG_H
#define CONFIG_H

// Pin definitions
#define SERVO1_PIN 18         // Servo 1 - Slot 1 (Medicine 1) 180° standard servo
#define SERVO2_PIN 5          // Servo 2 - Slot 2 (Medicine 2) 180° standard servo
#define BUZZER_PIN 19         // Buzzer for alarm
#define BATTERY_PIN 34        // Battery voltage monitoring (ADC pin)

// 180° standard position servo settings
#define SERVO_DEFAULT_HOME 0        // Default home angle (degrees)
#define SERVO_DEFAULT_DISPENSE 180  // Default dispense angle (degrees)
#define SERVO_DEFAULT_HOLD 500      // Default hold time at dispense position (ms)
#define SERVO_DEFAULT_MOVE 500      // Default time for servo to reach position (ms)
#define SLOTS_COUNT 2               // Number of medicine slots (1 servo per slot)

// WiFi AP credentials (must match mobile app config.ts)
#define AP_SSID "SmartMed_Device"
#define AP_PASSWORD "smartmed123"

// BLE UUIDs (must match mobile app BLEService.ts)
#define BLE_DEVICE_NAME "SmartMed"
#define SERVICE_UUID        "0000ffe0-0000-1000-8000-00805f9b34fb"
#define CHARACTERISTIC_UUID "0000ffe1-0000-1000-8000-00805f9b34fb"

// Timing constants
#define ALARM_INTERVAL 1000       // Alarm beep interval (ms)
#define ALARM_DURATION 30000      // Alarm duration before auto-stop (ms)
#define SERVO_MOVE_DELAY 1000     // Delay for servo movement completion

// Battery thresholds
#define BATTERY_LOW_THRESHOLD 20  // Low battery warning at 20%
#define BATTERY_CRITICAL 10       // Critical battery at 10%

// Maximum schedules
#define MAX_SCHEDULES 10

// Device states
enum DispenserState {
  IDLE,
  ALARM_RINGING,
  DISPENSING,
  DISPENSED,
  ERROR_STATE
};

// Schedule structure
struct MedicationSchedule {
  bool enabled;
  int hour;
  int minute;
  int intervalHours;  // Repeat interval in hours (0 = once daily)
  int slot;           // 1 = Slot 1 (Medicine 1), 2 = Slot 2 (Medicine 2)
  char name[32];
  unsigned long lastDispensed;
};

#endif
