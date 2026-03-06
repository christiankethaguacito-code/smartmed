#include <ESP32Servo.h>

using namespace std;

Servo myServo;
int servoPin = 18;

void setup() {
    myServo.attach(servoPin);
}

void loop() {
    myServo.write(100);
    delay(3000);
    
    myServo.write(90);
    delay(1000);
    
    myServo.write(80);
    delay(3000);
    
    myServo.write(50);
    delay(1000);
}