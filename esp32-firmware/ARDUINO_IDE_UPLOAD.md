# 📤 Upload to ESP32 Using Arduino IDE

## ✅ **Use This File:** `SmartMed_Simplified.ino`

This is the **production-ready simplified version** (no sensors needed).

---

## 🔧 **Arduino IDE Setup (One-Time)**

### 1. Install ESP32 Board Support

1. Open Arduino IDE
2. Go to: **File → Preferences**
3. In "Additional Board Manager URLs" add:
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
4. Click **OK**
5. Go to: **Tools → Board → Boards Manager**
6. Search: **"ESP32"**
7. Install: **"ESP32 by Espressif Systems"**
8. Wait for installation (~5 minutes)

### 2. Install Required Libraries

Go to: **Sketch → Include Library → Manage Libraries**

Install these libraries:
- **ESP32Servo** by Kevin Harrington (search "ESP32Servo")
- **ArduinoJson** by Benoit Blanchon (search "ArduinoJson")

Click **Install** for each.

---

## ⬆️ **Upload Steps**

### 1. Open the File

1. Open Arduino IDE
2. **File → Open**
3. Navigate to:
   ```
   C:\Users\USER\OneDrive\Desktop\smartmed\esp32-firmware\SmartMed_Simplified.ino
   ```
4. Click **Open**

### 2. Configure Board Settings

**Tools menu settings:**
- **Board:** "ESP32 Dev Module"
- **Upload Speed:** 921600
- **CPU Frequency:** 240MHz
- **Flash Frequency:** 80MHz
- **Flash Size:** 4MB
- **Partition Scheme:** "Default 4MB with spiffs"
- **Port:** Select your COM port (e.g., COM3, COM4)

**To find COM port:**
- Plug ESP32 into USB
- Tools → Port → (Select the one that appears)
- Usually shows as "COM3" or "Silicon Labs CP210x"

### 3. Upload!

1. Click **Upload** button (→ arrow icon)
2. OR press **Ctrl+U**
3. Wait ~30 seconds

**If stuck at "Connecting...":**
- Hold **BOOT** button on ESP32
- Keep holding until you see "Writing at..."
- Release button

### 4. Verify Upload

1. Click **Serial Monitor** (magnifying glass icon)
2. Set baud rate to: **115200**
3. Press **RESET** button on ESP32

**Expected output:**
```
=================================
SmartMed Dispenser Starting...
Simplified Version (No Sensors)
=================================

✓ Pins initialized
✓ Servo initialized at home position
✓ WiFi AP started
  SSID: SmartMed_Device
  IP: 192.168.4.1
✓ HTTP server started
✓ BLE initialized
✓ Loaded 0 schedules

=================================
SmartMed Dispenser Ready!
=================================

Type 'HELP' for commands
```

### 5. Test Commands

Type in Serial Monitor:
- `HELP` - Show all commands
- `TEST_SERVO` - Test servo motor
- `TEST_BUZZER` - Test buzzer
- `STATUS` - Show device info

---

## ✅ **Success Checklist**

Upload successful if you see:
- ✅ "Done uploading" message
- ✅ "SmartMed Dispenser Ready!" in Serial Monitor
- ✅ WiFi AP broadcasting (SmartMed_Device)
- ✅ Commands respond in Serial Monitor

---

## 🔌 **Next: Wire Your Hardware**

**After successful upload, you can wire:**
1. Servo to GPIO 18, 5V, GND
2. Buzzer to GPIO 19, GND

See [WIRING_SIMPLIFIED.md](../WIRING_SIMPLIFIED.md)

---

## 🆘 **Troubleshooting**

**"Board not found" / No COM port:**
- Install CH340 driver: https://sparks.gogo.co.nz/ch340.html
- Try different USB cable
- Try different USB port

**Compilation error:**
- Make sure ESP32 board is installed
- Install ESP32Servo and ArduinoJson libraries
- Restart Arduino IDE

**Upload fails:**
- Hold BOOT button while uploading
- Check correct COM port selected
- Close other programs using COM port

---

**Ready to upload!** 🚀
