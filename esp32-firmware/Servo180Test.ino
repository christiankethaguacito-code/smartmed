/**
 * Servo 180° Rotation Test - ESP32
 * Rotates servo from 0° to 180° and back, once every 3 seconds
 *
 * Wiring:
 * Servo RED    -> ESP32 5V (or VIN)
 * Servo BROWN  -> ESP32 GND
 * Servo ORANGE -> ESP32 GPIO 18
 */

#include <ESP32Servo.h>

Servo myServo;

const int SERVO_PIN  = 18;
const int CYCLE_TIME = 3000;  // Total cycle time in ms (3 seconds)
const int MOVE_TIME  = 500;   // Time to complete each sweep (ms)

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("============================");
  Serial.println(" Servo 180° Repeat Test");
  Serial.println("============================");
  Serial.println("1 full 180° sweep every 3 seconds");
  Serial.println();

  myServo.attach(SERVO_PIN);

  // Start at 0°
  myServo.write(0);
  Serial.println("Starting position: 0°");
  delay(1000);
}

void loop() {
  // --- Sweep 0° -> 180° ---
  Serial.println("Sweeping: 0° → 180°");
  for (int angle = 0; angle <= 180; angle += 5) {
    myServo.write(angle);
    delay(MOVE_TIME / 36);  // Spread 500ms over 36 steps (0-180 in steps of 5)
  }
  myServo.write(180);       // Ensure it reaches exactly 180°
  Serial.println("Reached: 180°");

  // --- Hold at 180° until the 3-second mark is reached ---
  // Elapsed so far ≈ MOVE_TIME ms, pause for remainder
  delay(CYCLE_TIME - MOVE_TIME);

  // --- Snap back to 0° ---
  myServo.write(0);
  Serial.println("Reset:   0°");
  delay(200);  // Short settle before next cycle
}
