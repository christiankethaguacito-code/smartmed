# SmartMed Dispenser

ESP32-based smart medication dispenser with React Native mobile app control. Features automated pill dispensing with alarm notifications, and **dual connectivity (WiFi Direct + Bluetooth LE)** - works completely **offline**, no internet required!

## ⚠️ Hardware Update: Simplified Setup

**This project now uses SIMPLIFIED HARDWARE** based on available materials:
- ✅ ESP32 DevKit, Servo Motor, Buzzer, Jumper Wires, Breadboard, Battery (optional)
- ❌ **No sensors required** (IR sensors removed from design)
- 🎯 **Faster assembly** (20 minutes vs 1-2 hours)
- 📱 **App-based confirmation** instead of automatic sensor detection

**📚 Documentation Quick Links:**
- 🚀 **[QUICK_START_SIMPLIFIED.md](QUICK_START_SIMPLIFIED.md)** - Build in 30 minutes! ⭐ START HERE
- 🔌 **[WIRING_SIMPLIFIED.md](WIRING_SIMPLIFIED.md)** - Complete wiring guide
- 📖 **[HARDWARE_SIMPLIFICATION_SUMMARY.md](HARDWARE_SIMPLIFICATION_SUMMARY.md)** - What changed & why
- 📚 **[DOCUMENTATION_INDEX.md](DOCUMENTATION_INDEX.md)** - Find any document
- 🆘 **[TROUBLESHOOTING_QUICK_GUIDE.md](TROUBLESHOOTING_QUICK_GUIDE.md)** - Fix problems fast

## 🎯 Key Features

- **Automated Dispensing**: Servo-based rotating disk mechanism (6-slot revolver design)
- **Smart Scheduling**: Set multiple medication schedules via mobile app
- **Time-Based Alarms**: Buzzer sounds at scheduled times
- **Manual Confirmation**: User confirms via app that medication was taken
- **Auto-Dispense**: Automatic dispensing after 30-second alarm timeout
- **Dual Connectivity**: 
  - **WiFi Direct** (AP Mode) - Full features, local HTTP server
  - **Bluetooth LE** - Basic features, direct pairing
- **100% Offline**: No internet, no cloud, no subscriptions - all local
- **Battery Powered**: Optimized for battery operation with voltage monitoring
- **Choice-Based Connection**: User selects WiFi Direct OR Bluetooth based on needs

## 📱 Mobile App

React Native cross-platform application (Android/iOS) with:
- **Connection Management**: Easy WiFi Direct or Bluetooth setup
- **Real-time Monitoring**: Device status, battery level, connection quality
- **Schedule Management**: Add, edit, toggle, and delete medication schedules
- **Manual Dispensing**: Dispense pills on-demand
- **Device Testing**: Test alarm and servo components
- **App Logger**: Built-in error and event logging system
- **Feature Availability**: Smart UI shows what features work on each connection type

### Connection Types

| Feature | WiFi Direct | Bluetooth |
|---------|-------------|-----------|
| Manual Dispense | ✅ | ✅ |
| Add Schedule | ✅ | ✅ |
| Toggle Schedule | ✅ | ✅ |
| View Schedules | ✅ | ❌ |
| Delete Schedule | ✅ | ❌ |
| Battery Status | ✅ | ❌ |
| Device Info | ✅ | ❌ |
| Firmware Updates | ✅ | ❌ |

## 🔌 How Connectivity Works

### WiFi Direct (Recommended)
The ESP32 creates its own WiFi Access Point - your phone connects directly to the device:
```
Phone → WiFi "SmartMed_Device" → ESP32 (192.168.4.1)
```
- **No router needed**
- **No internet required**
- **HTTP REST API** for full features
- Phone loses internet while connected (trade-off)

### Bluetooth LE (Basic Control)
Direct Bluetooth pairing for basic features:
```
Phone ←→ Bluetooth ←→ ESP32
```
- **Works anywhere** (10-30 meter range)
- **Phone keeps internet** connection
- **Limited features** (add/toggle schedules, manual dispense)
- Great for quick medication dispensing when away from WiFi

## 🔧 Hardware Requirements (Simplified Setup)

### Required Components
- **ESP32 DevKit** - Any ESP32 development board
- **Servo Motor** - SG90 or similar (rotating pill dispenser)
- **Passive Buzzer** - 5V buzzer for alarm
- **Jumper Wires** - Male-to-male breadboard wires
- **Breadboard** - For prototyping connections
- **Power Supply** - USB cable OR 18650 battery with TP4056 charger

### Optional Components
- **18650 Battery** - For portable/cordless operation (3.7V, 2000-3400mAh)
- **TP4056 Module** - USB charging module for battery
- **10kΩ Resistors (x2)** - Voltage divider for battery monitoring
- **Enclosure** - 3D printed or plastic box

**📚 Complete Assembly Guide:** See [WIRING_SIMPLIFIED.md](WIRING_SIMPLIFIED.md)

## 📐 Pin Connections (Simplified)

```
ESP32 Pin Connections:
├── GPIO 18 → Servo Signal (Orange wire)
├── GPIO 19 → Buzzer (+)
├── GPIO 2  → Status LED (Built-in, no wiring needed)
├── GPIO 34 → Battery Voltage Monitor (optional, via voltage divider)
├── 5V      → Servo VCC (Red wire)
└── GND     → All grounds (Servo GND, Buzzer -, Battery -)

Optional Battery Monitoring:
Battery (+) ─── 10kΩ ─┬─── 10kΩ ─── GND
                      │
                   GPIO 34
```

**⚠️ Note:** No external sensors required! The system uses time-based alarms with app confirmation.

## 🔨 Quick Hardware Setup

### Assembly Time: ~20 minutes

1. **Connect Servo** (3 wires)
   - Red → ESP32 5V
   - Brown/Black → ESP32 GND
   - Orange/Yellow → ESP32 GPIO 18

2. **Connect Buzzer** (2 wires)
   - (+) → ESP32 GPIO 19
   - (-) → ESP32 GND

3. **Optional: Battery Monitoring**
   - Install voltage divider (2x 10kΩ resistors)
   - Connect to GPIO 34

4. **Power Up**
   - USB: Connect micro USB cable
   - Battery: Connect via TP4056 to VIN/GND

**📖 Detailed Instructions:** [WIRING_SIMPLIFIED.md](WIRING_SIMPLIFIED.md) or [ESP32_SETUP_GUIDE.md](ESP32_SETUP_GUIDE.md)

## 💾 Software Installation

### ESP32 Firmware

#### Option 1: PlatformIO (Recommended)
```bash
# Install PlatformIO Core
pip install platformio

# Navigate to firmware directory
cd smartmed/esp32-firmware

# Install dependencies and upload
pio run --target upload

# Monitor serial output
pio device monitor
```

#### Option 2: Arduino IDE
1. Install Arduino IDE
2. Add ESP32 board support:
   - File → Preferences → Additional Board Manager URLs
   - Add: `https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json`
3. Install libraries via Library Manager:
   - ESP32Servo
   - ArduinoJson
   - Preferences (built-in)
4. Open `src/main.cpp`
5. Select board: ESP32 Dev Module
6. Upload

### Mobile App

```bash
# Navigate to app directory
cd smartmed/mobile-app

# Install dependencies
npm install
# or
yarn install

# Run on Android
npx react-native run-android

# Run on iOS
npx react-native run-ios
```

## 🔐 Configuration

### ESP32 WiFi Credentials
Edit `esp32-firmware/src/config.h`:
```cpp
#define AP_SSID "SmartMed-Dispenser"
#define AP_PASSWORD "smartmed2025"
```

### Pin Configuration
Adjust pin numbers in `config.h` based on your wiring:
```cpp
#define SERVO_PIN 18
#define BUZZER_PIN 19
#define IR_SENSOR_PIN 21
// ... etc
```

### Battery Calibration
Adjust voltage divider ratio in `battery.h`:
```cpp
#define VOLTAGE_DIVIDER_RATIO 2.0
#define BATTERY_MAX_VOLTAGE 4.2  // Full charge
#define BATTERY_MIN_VOLTAGE 3.0  // Cutoff
```

## 📡 Connectivity

### WiFi Direct (Recommended)
1. ESP32 creates access point: `SmartMed-Dispenser`
2. Connect phone to this network
3. App communicates via HTTP (192.168.4.1)
4. Full features available

**Advantages:**
- Faster communication
- All features accessible
- Better for schedule management
- Battery status monitoring

### Bluetooth LE
1. Enable Bluetooth on phone
2. Tap "Connect Bluetooth" in app
3. App scans for "SmartMed" device
4. Basic control available

**Advantages:**
- No WiFi configuration needed
- Lower power consumption
- Good for manual dispensing

## 🚀 Usage

### First Time Setup
1. Upload firmware to ESP32
2. Power on device (alarm will beep briefly)
3. Install mobile app
4. Connect via WiFi or Bluetooth
5. Add medication schedules

### Adding Medication Schedule
1. Open app → Schedule tab
2. Tap "Add Schedule"
3. Enter medication name
4. Set time (e.g., 9:00 AM)
5. Set interval (0 = once daily, or every X hours)
6. Save

### Dispensing Process
1. At scheduled time, alarm activates
2. Device waits for hand detection
3. Place hand under dispenser
4. Servo rotates disk to dispense pill
5. Pill drop confirmed → alarm stops
6. If no hand detected, alarm continues

### Manual Dispensing
1. Open app → Home screen
2. Tap "Manual Dispense"
3. Follow dispensing process above

## 🔋 Battery Life

Estimated battery life with 2000mAh battery:
- **Idle**: ~48-72 hours
- **Active WiFi**: ~24-36 hours
- **Bluetooth only**: ~40-60 hours

Power saving features:
- Light sleep when idle
- WiFi AP mode (lower power than station mode)
- Efficient servo control (powered only when moving)

## 🛠️ Troubleshooting

### Device Not Connecting
- **WiFi**: Ensure phone is connected to "SmartMed-Dispenser" network
- **Bluetooth**: Check Bluetooth permissions in phone settings
- **Both**: Power cycle ESP32 and restart app

### Servo Not Moving
- Check servo power connection (needs 5V)
- Verify servo pin in config.h matches wiring
- Test servo manually using Settings → Test Servo

### Alarm Not Sounding
- Check buzzer polarity
- Verify buzzer pin connection
- Test using Settings → Test Alarm

### Hand Detection Issues
- Adjust IR sensor position (5-10cm from hand)
- Check sensor orientation
- Verify IR_SENSOR_PIN connection
- Test with Serial Monitor to see raw sensor values

### Battery Reading Incorrect
- Calibrate voltage divider ratio in battery.h
- Check resistor values (should be equal)
- Verify ADC pin connection (GPIO 34)

## 📊 API Reference

### HTTP Endpoints (WiFi)

**GET /status**
```json
{
  "device": "SmartMed Dispenser",
  "state": 0,
  "alarmActive": false,
  "currentSlot": 0,
  "battery": 85,
  "connected": true,
  "scheduleCount": 3
}
```

**GET /schedules**
```json
[
  {
    "id": 0,
    "enabled": true,
    "hour": 9,
    "minute": 0,
    "interval": 0,
    "name": "Morning Vitamin"
  }
]
```

**POST /schedules**
```json
{
  "hour": 14,
  "minute": 30,
  "interval": 8,
  "name": "Aspirin"
}
```

**DELETE /schedules** - Clear all schedules

**POST /dispense** - Manual dispense

**POST /test**
```json
{
  "type": "alarm" // or "servo"
}
```

**GET /battery**
```json
{
  "percentage": 85,
  "voltage": 3.95,
  "isCharging": false,
  "isLow": false
}
```

### Bluetooth Commands

Send JSON commands via BLE characteristic:

**Get Status:**
```json
{"action": "getStatus"}
```

**Dispense:**
```json
{"action": "dispense"}
```

**Add Schedule:**
```json
{
  "action": "addSchedule",
  "hour": 9,
  "minute": 0,
  "interval": 0,
  "name": "Medication"
}
```

## 📝 License

This project is open source and available for personal use.

## 🤝 Contributing

Contributions welcome! Areas for improvement:
- RTC module integration for accurate timekeeping
- Cloud sync for backup/restore schedules
- Multiple dispensing slots with different medications
- Voice notifications
- Integration with health apps

## 📧 Support

For issues or questions, please open an issue in the repository.

## ⚠️ Safety Notice

- This device is for **demonstration purposes only**
- Not FDA approved for medical use
- Always verify medication schedules
- Keep device out of reach of children
- Consult healthcare provider for medication management

---

**Built with ❤️ using ESP32 and React Native**
