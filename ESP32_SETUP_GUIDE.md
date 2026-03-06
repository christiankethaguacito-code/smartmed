# SmartMed ESP32 Hardware Setup & Testing Guide

## 📋 Materials Checklist

### Required Components
- [ ] ESP32 Development Board (ESP32-DevKitC or compatible)
- [ ] Micro USB cable for programming
- [ ] SG90 Servo Motor (or similar 180° servo)
- [ ] Passive Buzzer (5V)
- [ ] Breadboard + Jumper wires
- [ ] Power supply (5V, 2A recommended) OR Battery setup:
  - 18650 Li-ion battery + holder
  - TP4056 charging module
  - Voltage divider resistors (10kΩ + 10kΩ for battery monitoring)

### Optional but Recommended
- [ ] Rotating pill dispenser mechanism (3D printed or commercial)
- [ ] Enclosure box
- [ ] Power switch
- [ ] Female headers for removable connections

### ⚠️ Note: Simplified Hardware Setup
This version uses **simplified hardware without sensors**. The system operates based on:
- **Time-based alarms** (buzzer sounds at scheduled times)
- **Manual confirmation** via mobile app (tap to confirm pill taken)
- **Visual indicator** (built-in LED shows status)
- **Automatic dispensing** after 30-second alarm timeout

---

## 🔧 Part 1: Hardware Assembly

### Step 1: Pin Connections

Connect components to ESP32 according to this wiring diagram:

```
ESP32 Pin    →    Component
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
GPIO 18      →    Servo Motor (Signal - Orange/Yellow wire)
GPIO 19      →    Buzzer (Positive +)
GPIO 2       →    Built-in LED (no external connection needed)
GPIO 34      →    Battery Voltage Divider (Middle point)
5V           →    Servo Motor (Red wire)
GND          →    All component grounds (Black/Brown wires)
```

**⚠️ Simplified Setup:** No external sensors required! This version uses time-based operation with app confirmation.

### Step 2: Detailed Wiring Instructions

#### **Servo Motor (Rotating Mechanism)**
```
ESP32 GPIO 18 ──→ Servo Signal Wire (Orange/Yellow)
ESP32 5V      ──→ Servo VCC (Red)
ESP32 GND     ──→ Servo GND (Brown/Black)
```

#### **Buzzer (Alarm)**
```
ESP32 GPIO 19 ──→ Buzzer (+)
ESP32 GND     ──→ Buzzer (-)
```

#### **Status LED (Built-in)**
```
No external wiring needed - ESP32 has built-in LED on GPIO 2
```
**Note:** Most ESP32 boards have a built-in LED on GPIO 2. If yours doesn't:
```
ESP32 GPIO 2 ──→ LED Anode (+)
LED Cathode (-) ──→ 220Ω Resistor ──→ ESP32 GND
```

#### **Battery Monitoring (Optional)**
```
Battery (+) ──→ 10kΩ Resistor ──→ ESP32 GPIO 34 ──→ 10kΩ Resistor ──→ GND
                                        ↑
                                (Middle point = Half voltage)
```
*This creates a voltage divider to safely read battery voltage*

### Step 3: Power Supply Setup

**Option A: USB Power (For Testing)**
- Connect ESP32 to computer via Micro USB
- Suitable for development and testing

**Option B: Battery Power (For Production)**
1. Connect 18650 battery to TP4056 charging module
2. Connect TP4056 output to ESP32 VIN and GND
3. Add voltage divider for battery monitoring
4. Battery voltage will be read on GPIO 34

---

## 💻 Part 2: Software Setup

### Step 1: Install PlatformIO

**Using VS Code:**
1. Open VS Code
2. Go to Extensions (Ctrl+Shift+X)
3. Search for "PlatformIO IDE"
4. Click Install
5. Restart VS Code

### Step 2: Open the Firmware Project

1. In VS Code, click PlatformIO icon in sidebar
2. Click "Open Project"
3. Navigate to: `smartmed/esp32-firmware/`
4. Click "Open"

### Step 3: Verify Dependencies

Check that `platformio.ini` has all required libraries:
```ini
lib_deps = 
    ESP32Servo
    ArduinoJson
```

### Step 4: Configure Settings (Optional)

Edit `src/config.h` if you need to change:

```cpp
// WiFi AP credentials (must match mobile app)
#define AP_SSID "SmartMed_Device"      // Network name
#define AP_PASSWORD "smartmed123"      // Password

// BLE name (must match mobile app)
#define BLE_DEVICE_NAME "SmartMed"

// Adjust servo angles for your mechanism
#define HOME_POSITION 0
#define DISPENSE_POSITION 60  // 60° for 6-slot disk
#define SLOTS_COUNT 6
```

---

## 📤 Part 3: Flash Firmware to ESP32

### Step 1: Connect ESP32

1. Connect ESP32 to computer via USB cable
2. Windows will install CH340 or CP2102 drivers automatically
3. Check Device Manager → Ports (COM & LPT) for COM port (e.g., COM3)

### Step 2: Build & Upload

**Using PlatformIO:**
1. Click PlatformIO icon in VS Code sidebar
2. Under "PROJECT TASKS", expand "esp32dev"
3. Click "Upload" (or press Ctrl+Alt+U)
4. Wait for compilation and upload (2-5 minutes first time)

**Expected Output:**
```
Building...
Linking...
Uploading...
Writing at 0x00010000... (100%)
Hash of data verified.

Leaving...
Hard resetting via RTS pin...
===================== [SUCCESS] Took 45.23 seconds =====================
```

### Step 3: Monitor Serial Output

1. Click "Monitor" in PlatformIO tasks (or Ctrl+Alt+S)
2. Set baud rate to **115200**
3. Press ESP32 reset button

**Expected Serial Output:**
```
SmartMed Dispenser Starting...
[WiFi] Starting Access Point...
[WiFi] AP SSID: SmartMed_Device
[WiFi] AP IP: 192.168.4.1
[HTTP] Server started on port 80
[BLE] Initializing...
[BLE] Device name: SmartMed
[BLE] Ready for connections
SmartMed Dispenser Ready!

=== Device Information ===
Device: SmartMed Dispenser v1.0
WiFi AP: SmartMed_Device
IP Address: 192.168.4.1
BLE Name: SmartMed
Schedules: 0/10
Battery: 100%
==========================
```

---

## 🧪 Part 4: Hardware Testing (Simplified Setup)

### Test 1: LED Status Indicator

**What to test:** Built-in LED on GPIO 2
**How to test:** LED should light up during alarm/dispensing
**Expected:** LED turns on when alarm rings or during dispensing
**If it fails:** Your ESP32 may not have built-in LED - add external LED + resistor

### Test 2: Servo Motor ⚙️

**Test via Serial Monitor:**
Type in Serial Monitor:
```
TEST_SERVO
```

**Expected:**
- Servo moves to 0° (home position)
- Waits 1 second
- Moves through positions: 60°, 120°, 180°
- Returns to 0°
- Serial shows: "Servo test complete - 6 slots demonstrated"

**If it fails:**
- Check servo power connections (needs 5V)
- Verify GPIO 18 signal connection
- Ensure servo has enough current (use external 5V if needed)
- Try slower movements if servo jitters

### Test 3: Buzzer 🔊

**Test via Serial Monitor:**
```
TEST_BUZZER
```

**Expected:**
- Buzzer beeps 3 times
- 500ms on, 500ms off pattern
- Serial shows: "Buzzer test complete"

**If it fails:**
- Check buzzer polarity (+ to GPIO 19, - to GND)
- Verify GPIO 19 connection
- Try different buzzer (some passive buzzers are very quiet)
- Make sure it's a **passive buzzer** not active

### Test 4: Battery Monitoring 🔋

**Test via Serial Monitor:**
```
TEST_BATTERY
```

**Expected:**
```
Battery Voltage: 4.12V
Battery Level: 85%
Status: Good
```

**If it fails:**
- Verify voltage divider resistors (10kΩ each)
- Check GPIO 34 connection
- Ensure battery is connected
- If using USB power, reading will show ~0V (this is normal)

### ✅ Basic Tests Complete!

**If all tests passed:**
- ✅ Servo rotates smoothly
- ✅ Buzzer beeps clearly  
- ✅ LED lights up
- ✅ Battery reads correctly (if using battery)

**You're ready to test with the mobile app!** 📱

---

## 📱 Part 5: Mobile App Connection Testing

### Test 1: WiFi Direct Connection

#### On ESP32:
1. Ensure ESP32 is powered on
2. Check Serial Monitor shows: `WiFi AP: SmartMed_Device`

#### On Mobile Phone:
1. Open phone **WiFi Settings**
2. Look for network: **SmartMed_Device**
3. Connect using password: **smartmed123**
4. Wait for "Connected" status

#### In SmartMed App:
1. Open SmartMed app
2. Go to **Settings** tab
3. Tap **"Device Connection"**
4. Select **"WiFi Direct"** mode
5. Tap **"Connect WiFi"** button

**Expected:**
- App shows: "✅ Connected to SmartMed Device"
- ESP32 Serial Monitor shows: `[HTTP] Client connected`
- Green indicator appears in app

**If it fails:**
- Verify phone is connected to SmartMed_Device WiFi
- Check firewall/VPN not blocking connection
- Try tapping "Test Connection" in app

### Test 2: BLE Connection

#### In SmartMed App:
1. Disconnect from WiFi
2. Enable phone Bluetooth
3. Go to **Settings → Device Connection**
4. Select **"Bluetooth (BLE)"** mode
5. Tap **"Scan for Devices"**
6. Select **"SmartMed"** from list

**Expected:**
- Device appears in scan list
- App shows: "✅ Connected via Bluetooth"
- ESP32 Serial Monitor shows: `[BLE] Device connected`

**If it fails:**
- Check phone Bluetooth is enabled
- Verify BLE UUIDs match in config
- Try restarting ESP32

### Test 3: API Communication

#### Test Health Check:
1. Connect via WiFi Direct
2. In app, go to **Developer Screen**
3. Tap **"Test Connection"** button

**Expected App Response:**
```json
{
  "status": "ok"
}
```

**Expected Serial Monitor:**
```
[HTTP] GET /api/health
[HTTP] Response: 200 OK
```

#### Test Get Status:
1. In app Developer Screen, tap **"Get Status"**

**Expected App Response:**
```json
{
  "device": "SmartMed Dispenser",
  "state": 0,
  "alarmActive": false,
  "currentSlot": 0,
  "battery": 100,
  "connected": true,
  "scheduleCount": 0
}
```

---

## 🔄 Part 6: End-to-End Integration Testing

### Test 1: Add Schedule via App

**Steps:**
1. Connect app to ESP32 (WiFi or BLE)
2. Go to **Schedule** tab
3. Tap **"+ Add Schedule"**
4. Set time: 14:30 (2:30 PM)
5. Name: "Test Medication"
6. Tap **"Save"**

**Expected on App:**
- Schedule appears in list
- Shows "Active" status

**Expected on ESP32 Serial:**
```
[HTTP] POST /api/schedules
[Schedule] New schedule added: Test Medication at 14:30
[Storage] Schedule saved to flash memory
```

**Verification:**
- Restart ESP32
- Schedule should still be there (persisted)

### Test 2: Manual Dispense

**Steps:**
1. In app, go to **Home** screen
2. Tap **"Dispense Now"** button

**Expected Sequence:**
1. **ESP32 Serial:**
   ```
   [Dispense] Manual dispense triggered
   [Alarm] Starting alarm sequence
   [Buzzer] Beep beep beep...
   ```

2. **Hardware Action:**
   - Buzzer sounds alarm
   - LED blinks
   - App shows "Waiting for hand..."

3. **Place hand near IR sensor**

4. **ESP32 Serial:**
   ```
   [IR] Hand detected
   [Servo] Rotating to dispense position
   [Servo] Position: 0° → 60°
   ```

5. **Hardware Action:**
   - Servo rotates 60°
   - Pill drops
   - Pill sensor detects

6. **ESP32 Serial:**
   ```
   [Pill] Pill drop detected
   [Servo] Returning to home position
   [Dispense] Completed successfully
   ```

7. **App shows:** "✅ Medication dispensed successfully"

### Test 3: Scheduled Dispense

**Steps:**
1. Set ESP32 time to current time (auto-syncs via WiFi)
2. Add schedule for 2 minutes from now
3. Wait for scheduled time

**Expected Sequence:**
1. **At scheduled time, ESP32 Serial:**
   ```
   [Schedule] Time match: Test Medication (14:30)
   [Alarm] Triggering scheduled dispense
   ```

2. Same dispensing sequence as Test 2
3. App receives notification (if in foreground)

### Test 4: Battery Alert

**Steps:**
1. In Serial Monitor, type:
   ```
   SET_BATTERY 15
   ```

**Expected:**
- ESP32 Serial: `[Battery] Low battery warning: 15%`
- App shows battery warning icon
- Status shows "⚠️ Low Battery"

---

## 🐛 Part 7: Troubleshooting

### Problem: ESP32 won't flash

**Solutions:**
- Hold BOOT button while uploading
- Check USB cable (use data cable, not charge-only)
- Install CH340 drivers manually
- Try different USB port
- Reduce upload speed in platformio.ini:
  ```ini
  upload_speed = 115200
  ```

### Problem: WiFi AP not appearing

**Solutions:**
- Check Serial Monitor for errors
- Verify ESP32 has power (LED on)
- Reset ESP32 and wait 10 seconds
- Check phone WiFi is enabled and can see 2.4GHz networks
- Some phones hide weak signals - get closer

### Problem: App can't connect to ESP32

**Solutions:**
- Verify phone connected to SmartMed_Device WiFi
- Check IP address is 192.168.4.1 in app config
- Disable mobile data on phone
- Check firewall/security apps
- Try using BLE mode instead

### Problem: Servo not moving

**Solutions:**
- Check servo has enough power (use external 5V 2A)
- Verify GPIO 18 connection
- Test servo separately with simple sketch
- Check servo isn't mechanically stuck
- Adjust DISPENSE_POSITION in config.h

### Problem: Sensors not detecting

**Solutions:**
- Adjust sensor potentiometers
- Check sensor VCC is 5V, not 3.3V
- Verify sensor OUT connects to correct GPIO
- Test sensor LED indicators
- Check for loose connections

### Problem: BLE not connecting

**Solutions:**
- Ensure Bluetooth enabled on phone
- Grant location permissions (required for BLE on Android)
- Check BLE UUIDs match in firmware and app
- Reset Bluetooth on phone
- Clear app data and reconnect

---

## ✅ Part 8: Final Verification Checklist

### Hardware Checklist
- [ ] All components powered and responding
- [ ] Servo moves smoothly through full range
- [ ] Buzzer produces clear sound
- [ ] IR sensor detects hand at 5-10cm
- [ ] Pill sensor detects drops
- [ ] LED indicates status correctly
- [ ] Battery monitoring shows voltage
- [ ] No loose connections

### Firmware Checklist
- [ ] Firmware uploaded successfully
- [ ] Serial Monitor shows "Ready" message
- [ ] WiFi AP created: SmartMed_Device
- [ ] BLE advertising: SmartMed
- [ ] HTTP server responding on 192.168.4.1
- [ ] Schedules persist after restart

### App Integration Checklist
- [ ] App connects via WiFi Direct
- [ ] App connects via BLE
- [ ] Can add schedules from app
- [ ] Can delete schedules from app
- [ ] Manual dispense works end-to-end
- [ ] Scheduled dispense triggers correctly
- [ ] Battery status updates in app
- [ ] Real-time status updates work

### Production Ready Checklist
- [ ] Enclosure assembled
- [ ] All wires secured
- [ ] Power switch installed
- [ ] Battery charged
- [ ] Tested for 24+ hours
- [ ] Multiple dispense cycles completed
- [ ] No memory leaks (monitor Serial over time)
- [ ] Schedules working reliably

---

## 📊 Performance Benchmarks

**Expected Metrics:**
- **WiFi Connection Time:** < 5 seconds
- **BLE Connection Time:** < 10 seconds
- **API Response Time:** < 200ms
- **Dispense Cycle Time:** 10-15 seconds
- **Battery Life:** 2-4 weeks (with 4 dispenses/day)
- **Schedule Accuracy:** ± 5 seconds
- **Memory Usage:** ~60% flash, ~30% RAM

---

## 🎯 Next Steps After Testing

1. **Mechanical Assembly:**
   - Mount servo to pill dispenser mechanism
   - Attach rotating disk with 6 compartments
   - Position sensors correctly
   - Seal enclosure

2. **Calibration:**
   - Fine-tune servo angles for your mechanism
   - Adjust sensor detection distances
   - Test with actual pills/vitamins
   - Calibrate battery voltage readings

3. **Extended Testing:**
   - Run for 48 hours straight
   - Test all 6 pill slots
   - Verify schedule accuracy over days
   - Test battery charging cycle

4. **User Testing:**
   - Have someone else use the device
   - Gather feedback on alarm volume
   - Check if dispense timing is obvious
   - Verify app is intuitive

---

## 📞 Support

If you encounter issues not covered in this guide:

1. Check Serial Monitor for error messages
2. Enable verbose logging in config.h:
   ```cpp
   #define DEBUG_MODE 1
   ```
3. Review [API_REFERENCE.md](esp32-firmware/API_REFERENCE.md)
4. Review [CONNECTION_GUIDE.md](esp32-firmware/CONNECTION_GUIDE.md)

---

**Good luck with your build! 🚀**
