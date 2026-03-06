/**
 * Simple Servo Test - ESP32
 * Tests if servo motor rotates correctly
 * 
 * Wiring:
 * Servo RED    -> ESP32 5V
 * Servo BROWN  -> ESP32 GND
 * Servo ORANGE -> ESP32 GPIO 18
 */

#include <ESP32Servo.h>

Servo testServo;

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  Serial.println("\n=============================");
  Serial.println("ESP32 Servo Test");
  Serial.println("=============================\n");
  
  // Attach servo to GPIO 18
  testServo.attach(18);
  Serial.println("Servo attached to GPIO 18");
  
  // Move to home position
  testServo.write(0);
  Serial.println("Servo at 0° (home position)");
  delay(2000);
}

void loop() {
  Serial.println("\n--- Starting Servo Test Sequence ---");
  
  // Test 6 positions (for 6-slot pill dispenser)
  for (int slot = 0; slot < 6; slot++) {
    int angle = slot * 60;  // 0°, 60°, 120°, 180°, 240°, 300°
    
    Serial.print("Moving to slot ");
    Serial.print(slot);
    Serial.print(" -> ");
    Serial.print(angle);
    Serial.println("°");
    
    testServo.write(angle);
    delay(2000);  // Wait 2 seconds at each position
  }
  
  // Return to home
  Serial.println("\nReturning to home (0°)");
  testServo.write(0);
  delay(3000);
  
  Serial.println("\n✓ Test cycle complete!");
  Serial.println("Waiting 3 seconds before next cycle...\n");
  delay(3000);
}
