#ifndef CONFIG_H
#define CONFIG_H

// Pin definitions
#define SERVO_PIN 18          // Servo motor for rotating disk
#define BUZZER_PIN 19         // Buzzer for alarm
#define IR_SENSOR_PIN 21      // IR sensor to detect hand
#define PILL_DETECT_PIN 22    // Sensor to confirm pill dropped
#define LED_PIN 2             // Status LED
#define BATTERY_PIN 34        // Battery voltage monitoring (ADC pin)

// Servo positions (adjust based on your rotating disk mechanism)
#define HOME_POSITION 0       // Home position
#define DISPENSE_POSITION 60  // Rotation angle to dispense one pill (60° for 6-slot disk)
#define SLOTS_COUNT 6         // Number of pill slots in rotating disk

// WiFi AP credentials (must match mobile app config.ts)
#define AP_SSID "SmartMed_Device"
#define AP_PASSWORD "smartmed123"

// BLE UUIDs (must match mobile app BLEService.ts)
#define BLE_DEVICE_NAME "SmartMed"
#define SERVICE_UUID        "0000ffe0-0000-1000-8000-00805f9b34fb"
#define CHARACTERISTIC_UUID "0000ffe1-0000-1000-8000-00805f9b34fb"

// Timing constants
#define ALARM_INTERVAL 1000       // Alarm beep interval (ms)
#define HAND_DETECT_TIMEOUT 30000 // Wait 30 seconds for hand detection
#define SERVO_MOVE_DELAY 1000     // Delay for servo movement completion

// Battery thresholds
#define BATTERY_LOW_THRESHOLD 20  // Low battery warning at 20%
#define BATTERY_CRITICAL 10       // Critical battery at 10%

// Maximum schedules
#define MAX_SCHEDULES 10

// Device states
enum DispenserState {
  IDLE,
  ALARM_TRIGGERED,
  WAITING_FOR_HAND,
  DISPENSING,
  PILL_DROPPED,
  ERROR_STATE
};

// Schedule structure
struct MedicationSchedule {
  bool enabled;
  int hour;
  int minute;
  int intervalHours;  // Repeat interval in hours (0 = once daily)
  char name[32];
  unsigned long lastDispensed;
};

#endif
