# SmartMed Quick Troubleshooting Guide

## 🚀 Quick Start - First Time Setup

### Initial Setup in 5 Steps

**1. Flash Firmware (5 minutes)**
```
1. Connect ESP32 via USB
2. Open VS Code with PlatformIO
3. Click Upload button
4. Wait for "SUCCESS"
5. Open Serial Monitor (115200 baud)
```

**2. Verify Hardware (2 minutes)**
```
✓ LED blinks on boot
✓ Serial shows "SmartMed Dispenser Ready!"
✓ WiFi AP: SmartMed_Device
✓ BLE: SmartMed
```

**3. Connect Phone (1 minute)**
```
1. Open phone WiFi settings
2. Connect to "SmartMed_Device"
3. Password: smartmed123
```

**4. Launch App (30 seconds)**
```
1. Open SmartMed app
2. Go to Settings → Device Connection
3. Tap "Connect WiFi"
4. See green checkmark ✅
```

**5. Test Dispense (1 minute)**
```
1. Go to Home tab
2. Tap "Dispense Now"
3. Buzzer sounds
4. Place hand near IR sensor
5. Servo rotates
6. Success! 🎉
```

---

## ⚠️ Common Problems & Quick Fixes

### Problem 1: ESP32 Won't Flash

**Symptom:** Upload fails, errors in PlatformIO

**Quick Fixes (try in order):**

```
□ Hold BOOT button while clicking Upload
□ Try different USB cable (must be data cable)
□ Install CH340 driver: 
  https://sparks.gogo.co.nz/ch340.html
□ Change USB port (try USB 2.0 port)
□ Reduce upload speed:
  Add to platformio.ini:
  upload_speed = 115200
```

**Still failing?**
- Press and HOLD BOOT button
- Click Upload
- Release BOOT when "Connecting..." appears

---

### Problem 2: WiFi Network Not Showing

**Symptom:** "SmartMed_Device" doesn't appear in WiFi list

**Quick Fixes:**

```
□ Check Serial Monitor shows:
  "WiFi AP: SmartMed_Device"
  "AP IP: 192.168.4.1"
  
□ Wait 10 seconds after boot

□ Get closer to ESP32 (< 2 meters)

□ Check phone supports 2.4GHz WiFi
  (5GHz won't work)

□ Disable VPN on phone

□ Restart ESP32 (press RESET button)

□ Check power supply (needs stable 5V)
```

**Verify in code:**
```cpp
// In src/config.h
#define AP_SSID "SmartMed_Device"  // Check spelling
#define AP_PASSWORD "smartmed123"
```

---

### Problem 3: App Won't Connect

**Symptom:** "Failed to connect" or timeout

**WiFi Direct Mode:**

```
✓ Phone connected to SmartMed_Device WiFi?
  Settings → WiFi → should show "Connected"

✓ Phone has IP 192.168.4.x?
  Settings → WiFi → SmartMed_Device → Details

✓ Disable mobile data
  Prevents phone from preferring cellular

✓ Disable VPN/firewall apps
  Can block local network access

✓ Try airplane mode + WiFi on
  Forces WiFi-only connection

✓ Check app config:
  IP should be 192.168.4.1
  Port should be 80
```

**BLE Mode:**

```
✓ Bluetooth enabled on phone?

✓ Location permission granted?
  (Required for BLE on Android)
  Settings → Apps → SmartMed → Permissions

✓ Clear Bluetooth cache:
  Settings → Apps → Bluetooth → Clear Cache

✓ "SmartMed" appears in scan list?
  If no: restart ESP32

✓ UUIDs match in firmware and app?
```

---

### Problem 4: Servo Not Moving

**Symptom:** No servo movement during dispense

**Quick Fixes:**

```
□ Check servo power connections:
  Red wire → 5V
  Brown/Black → GND
  Orange/Yellow → GPIO 18

□ Test servo manually:
  In Serial Monitor, type: TEST_SERVO

□ Check power supply:
  Servo needs 500mA+
  USB port may not provide enough
  → Use external 5V 2A power supply

□ Verify servo works:
  Connect to Arduino with simple sketch
  If broken, replace servo

□ Adjust angles in config.h:
  #define HOME_POSITION 0
  #define DISPENSE_POSITION 60
  Try different values (30, 45, 90)
```

**Test Command:**
```cpp
// In Serial Monitor (115200 baud)
TEST_SERVO
```

Expected: Servo moves 0° → 60° → 0°

---

### Problem 5: Buzzer Silent

**Symptom:** No sound during alarm

**Quick Fixes:**

```
□ Check buzzer type:
  PASSIVE buzzer required (has circuit inside)
  ACTIVE buzzer won't work

□ Check polarity:
  + → GPIO 19
  - → GND

□ Test buzzer:
  In Serial Monitor: TEST_BUZZER

□ Try different buzzer:
  Some are very quiet
  Get louder 5V buzzer

□ Check GPIO 19 connection:
  Use multimeter to test voltage
  Should pulse during alarm
```

**Alternative:**
Replace buzzer with small speaker (+ 100Ω resistor)

---

### Problem 6: Sensors Not Detecting

**IR Hand Sensor:**

```
□ Adjust potentiometer on sensor module
  Turn clockwise for more sensitivity
  
□ Test LED indicator:
  Should light when hand detected
  
□ Check detection distance:
  Should work at 5-10cm
  Too far: increase sensitivity
  Too close: decrease sensitivity
  
□ Verify wiring:
  VCC → 5V (NOT 3.3V)
  GND → GND
  OUT → GPIO 21
  
□ Clean sensor lens:
  Dust can block IR beam
```

**Pill Detection Sensor:**

```
□ Similar steps as IR sensor above
  
□ Check sensor alignment:
  Must be in pill drop path
  
□ Test with hand/object:
  Should detect any obstruction
  
□ Verify GPIO 22 connection
```

**Test in Serial Monitor:**
Wave hand → Should see: "Hand detected!"

---

### Problem 7: Battery Not Showing

**Symptom:** Battery shows 0% or wrong value

**Quick Fixes:**

```
□ Check voltage divider:
  Battery + → 10kΩ → GPIO 34 → 10kΩ → GND
  
□ Use correct resistors:
  Both must be 10kΩ (equal values)
  
□ Verify GPIO 34 connection:
  Must be ADC-capable pin
  
□ Test battery voltage:
  Use multimeter: should be 3.7-4.2V
  
□ Calibrate in code:
  Adjust voltage calculation if needed
```

**Manual Test:**
```cpp
// In Serial Monitor
TEST_BATTERY
```

Expected: Shows voltage and percentage

---

### Problem 8: Schedules Not Saving

**Symptom:** Schedules disappear after restart

**Quick Fixes:**

```
□ Check Serial Monitor for errors:
  Should show "Schedule saved"
  
□ Verify flash memory:
  Preferences library should work
  
□ Try erasing flash:
  PlatformIO → Erase Flash
  Re-upload firmware
  
□ Add schedule via Serial Monitor:
  ADD_SCHEDULE 8 0 12 "Test Med"
  (hour minute interval name)
```

**Verify persistence:**
1. Add schedule
2. Restart ESP32
3. Check if schedule still there

---

### Problem 9: BLE Won't Connect

**Symptom:** Can't find or connect to "SmartMed" via Bluetooth

**Quick Fixes:**

```
□ Android permissions:
  Settings → Apps → SmartMed
  → Permissions
  → Location: Allow
  → Bluetooth: Allow
  → Nearby devices: Allow (Android 12+)

□ Enable location services:
  BLE requires location on Android
  Settings → Location → On

□ Restart Bluetooth:
  Phone Settings → Bluetooth
  → Turn off → Wait 5s → Turn on

□ Clear Bluetooth cache:
  Settings → Apps → Bluetooth
  → Storage → Clear Cache

□ Forget device:
  If previously paired, forget and re-pair

□ Check UUIDs match:
  Firmware config.h and app config.ts
```

**For iOS:**
- BLE usually works better
- No location permission needed
- Just ensure Bluetooth is on

---

### Problem 10: App Crashes

**Symptom:** App closes unexpectedly

**Quick Fixes:**

```
□ Clear app data:
  Settings → Apps → SmartMed
  → Storage → Clear Data

□ Reinstall app:
  Uninstall completely
  Reinstall from build

□ Check logs:
  Enable Developer Mode in app
  Settings → Developer Screen
  → View logs for errors

□ Update React Native:
  cd mobile-app/SmartMedApp
  npm update

□ Check phone OS version:
  Android 8+ or iOS 12+ required
```

---

### Problem 11: Scheduled Dispense Not Triggering

**Symptom:** Alarm doesn't go off at scheduled time

**Quick Fixes:**

```
□ Verify schedule is enabled:
  Should show toggle ON in app
  
□ Check ESP32 clock:
  Time may be wrong
  Needs NTP or manual set
  
□ Verify time format:
  24-hour format (14:30 not 2:30 PM)
  
□ Check interval setting:
  0 = once daily
  12 = every 12 hours
  
□ Monitor Serial output:
  Should show "Time match" when triggered
  
□ Verify schedule saved:
  GET /api/schedules
  Check schedule exists
```

**Test with near-future time:**
Set schedule for 2 minutes from now, observe

---

## 🔍 Diagnostic Commands

**Serial Monitor Commands (115200 baud):**

```
TEST_SERVO       → Test servo movement
TEST_BUZZER      → Test buzzer sound
TEST_BATTERY     → Check battery status
TEST_WIFI        → Test WiFi AP
TEST_BLE         → Test BLE advertising
TEST_IR          → Test IR sensor
TEST_PILL        → Test pill sensor
GET_STATUS       → Show device status
GET_SCHEDULES    → List all schedules
CLEAR_FLASH      → Erase all schedules
REBOOT           → Restart ESP32
```

---

## 📊 Health Check Procedure

**Run this every time before testing:**

### 1. Hardware Check (30 seconds)

```
✓ Power LED on?
✓ USB connected or battery charged?
✓ All wires secure?
✓ Servo moves freely (no mechanical jam)?
```

### 2. Serial Monitor Check (30 seconds)

```
✓ Open Serial Monitor (115200 baud)
✓ Press ESP32 RESET button
✓ Should see:
  "SmartMed Dispenser Starting..."
  "WiFi AP: SmartMed_Device"
  "BLE: SmartMed"
  "SmartMed Dispenser Ready!"
```

### 3. Network Check (1 minute)

```
✓ Phone WiFi sees "SmartMed_Device"
✓ Can connect with password "smartmed123"
✓ Phone gets IP 192.168.4.x
✓ Can ping 192.168.4.1 (optional)
```

### 4. App Check (1 minute)

```
✓ App launches without crashes
✓ Can connect to device
✓ Status shows "Connected"
✓ Battery level displays
✓ Can view schedules
```

### 5. Function Check (2 minutes)

```
✓ Can add schedule
✓ Can delete schedule
✓ Manual dispense works
✓ Servo responds
✓ Buzzer sounds
```

**All checks pass?** → System healthy! ✅

**Any check fails?** → See specific problem above

---

## 🆘 Emergency Reset Procedure

**When nothing works:**

### Full Reset Steps:

**1. Erase ESP32 Flash**
```
PlatformIO → esp32dev → Platform → Erase Flash
Wait for completion
```

**2. Re-upload Firmware**
```
PlatformIO → esp32dev → General → Upload
Wait for "SUCCESS"
```

**3. Factory Reset App**
```
Phone Settings → Apps → SmartMed
→ Storage → Clear Data
→ Uninstall
→ Reinstall
```

**4. Test Basic Function**
```
1. Open Serial Monitor
2. Type: TEST_SERVO
3. Should see servo move
4. If yes: proceed to full setup
5. If no: hardware problem
```

---

## 📞 Getting Help

### Before Asking for Help:

**Collect this information:**

1. **Serial Monitor Output**
   - Copy last 50 lines
   - Include boot sequence

2. **Hardware Photos**
   - Wiring connections
   - Component close-ups

3. **App Screenshots**
   - Error messages
   - Connection status
   - Settings screen

4. **Environment Details**
   - Phone model & OS version
   - ESP32 board model
   - Power supply type

5. **What You Tried**
   - List troubleshooting steps already done
   - What worked/didn't work

### Check These First:

- [ ] Read ESP32_SETUP_GUIDE.md
- [ ] Checked wiring diagram
- [ ] Verified config files match
- [ ] Ran health check procedure
- [ ] Tried emergency reset

### Resources:

- **Setup Guide:** ESP32_SETUP_GUIDE.md
- **API Reference:** esp32-firmware/API_REFERENCE.md
- **Connection Guide:** esp32-firmware/CONNECTION_GUIDE.md
- **Compatibility Tests:** COMPATIBILITY_TEST_CHECKLIST.md

---

## ✅ Success Indicators

**You know it's working when:**

✅ Serial shows "SmartMed Dispenser Ready!"
✅ WiFi network "SmartMed_Device" visible
✅ App shows green "Connected" status
✅ Can add/delete schedules
✅ Manual dispense completes full cycle
✅ Buzzer sounds clear alarm
✅ Servo rotates smoothly
✅ Battery shows percentage
✅ Schedules persist after restart
✅ Scheduled dispense triggers on time

**If all above work → You're ready to go! 🎉**

