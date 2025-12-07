# SmartMed ESP32 Connection Guide

## Overview
The SmartMed Dispenser supports **two connection methods**:
1. **WiFi Direct (AP Mode)** - Full features, local network
2. **Bluetooth Low Energy (BLE)** - Basic features, direct pairing

Both work **completely offline** - no internet required!

---

## 🔷 WiFi Direct Connection

### How It Works
The ESP32 creates its own WiFi Access Point (like a mini router). Your phone connects directly to the ESP32's network.

### Connection Process

#### 1. ESP32 Side (Automatic on boot)
```cpp
// In main.cpp setup()
WiFi.mode(WIFI_AP);
WiFi.softAP("SmartMed_Device", "smartmed123");
// ESP32 is now at IP: 192.168.4.1
```

#### 2. User Side
1. **Turn on SmartMed Dispenser**
2. **Open phone WiFi settings**
3. **Look for network:** `SmartMed_Device`
4. **Connect using password:** `smartmed123`
5. **Phone gets IP:** `192.168.4.x` (assigned by ESP32)
6. **Open SmartMed App**
7. **Go to Settings → Device Connection**
8. **Tap "Connect WiFi"**

#### 3. App Connection Test
```typescript
// App sends HTTP GET request
GET http://192.168.4.1/api/health

// ESP32 responds
HTTP 200 OK
{"status": "ok"}

// ✅ Connected!
```

### Available Features (WiFi Direct)
- ✅ View all schedules
- ✅ Add schedules
- ✅ Delete schedules
- ✅ Clear all schedules
- ✅ Manual dispense
- ✅ Toggle schedule on/off
- ✅ Get battery status
- ✅ Get device info
- ✅ Test alarm/servo
- ✅ Check firmware updates
- ✅ Real-time status updates

### WiFi Direct API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check (connection test) |
| `/api/status` | GET | Get device status |
| `/api/schedules` | GET | Get all schedules |
| `/api/schedules` | POST | Add new schedule |
| `/api/schedules` | DELETE | Delete specific schedule |
| `/api/schedules/toggle` | PUT | Enable/disable schedule |
| `/api/dispense` | POST | Manual dispense |
| `/api/battery` | GET | Get battery status |
| `/api/device/info` | GET | Get device information |
| `/api/signal` | GET | Get WiFi signal strength |
| `/api/firmware` | GET | Check firmware version |
| `/api/test` | POST | Test alarm or servo |

### Example HTTP Requests

**Add Schedule:**
```http
POST http://192.168.4.1/api/schedules
Content-Type: application/json

{
  "hour": 8,
  "minute": 0,
  "interval": 12,
  "name": "Morning Pills"
}
```

**Manual Dispense:**
```http
POST http://192.168.4.1/api/dispense
Content-Type: application/json

{
  "timestamp": 1234567890
}
```

---

## 🔵 Bluetooth (BLE) Connection

### How It Works
The ESP32 advertises itself as a BLE peripheral device. Your phone scans for and connects to it directly.

### Connection Process

#### 1. ESP32 Side (Automatic on boot)
```cpp
// In main.cpp setup()
BLEDevice::init("SmartMed");
// Creates BLE GATT Server
// Service UUID: 0000ffe0-0000-1000-8000-00805f9b34fb
// Characteristic UUID: 0000ffe1-0000-1000-8000-00805f9b34fb
// Starts advertising
```

#### 2. User Side
1. **Turn on SmartMed Dispenser**
2. **Ensure phone Bluetooth is ON**
3. **Open SmartMed App**
4. **Go to Settings → Device Connection**
5. **Tap "Connect Bluetooth"**
6. **App requests Bluetooth permission** (grant it)
7. **App scans for BLE devices** (10 seconds)
8. **Finds "SmartMed"**
9. **Auto-connects to first device**
10. **✅ Connected!**

#### 3. App Connection Test
```typescript
// App scans for devices
bleManager.startDeviceScan([SERVICE_UUID], ...)

// Finds device: "SmartMed"
// Connects via BLE
device.connect()

// Discovers services
device.discoverAllServicesAndCharacteristics()

// Reads characteristic
device.readCharacteristicForService(SERVICE_UUID, CHARACTERISTIC_UUID)

// ✅ Connected!
```

### Available Features (Bluetooth)
- ✅ Manual dispense
- ✅ Add schedules
- ✅ Toggle schedule on/off
- ✅ Get device status
- ❌ View schedules (requires WiFi)
- ❌ Delete schedules (requires WiFi)
- ❌ Battery details (requires WiFi)
- ❌ Device info (requires WiFi)
- ❌ Firmware updates (requires WiFi)

### BLE Command Protocol

Commands are sent as JSON strings via BLE characteristic write.

**Get Status:**
```json
{
  "action": "getStatus"
}
```

**Manual Dispense:**
```json
{
  "action": "dispense"
}
```

**Add Schedule:**
```json
{
  "action": "addSchedule",
  "hour": 8,
  "minute": 0,
  "interval": 12,
  "name": "Morning Pills"
}
```

**Toggle Schedule:**
```json
{
  "action": "toggleSchedule",
  "id": 0,
  "enabled": true
}
```

---

## 🔄 Connection Switching

The app enforces **choice-based connection**:
- When you connect via WiFi Direct, it **automatically disconnects Bluetooth** (if connected)
- When you connect via Bluetooth, it **automatically disconnects WiFi Direct** (if connected)
- Only **ONE** connection active at a time

### Why?
- Simplifies user experience
- Prevents conflicting commands
- Clearer feature availability
- Better resource management on ESP32

---

## 📱 App Integration

### Mobile App Config (config.ts)
```typescript
export const WIFI_CONFIG = {
  SSID: 'SmartMed_Device',      // Must match ESP32 AP_SSID
  PASSWORD: 'smartmed123',       // Must match ESP32 AP_PASSWORD
  API_URL: 'http://192.168.4.1', // ESP32's local IP
  PORT: 80
};

export const BLE_CONFIG = {
  SERVICE_UUID: '0000ffe0-0000-1000-8000-00805f9b34fb',
  CHARACTERISTIC_UUID: '0000ffe1-0000-1000-8000-00805f9b34fb',
  DEVICE_NAME: 'SmartMed'
};
```

### ESP32 Firmware Config (config.h)
```cpp
#define AP_SSID "SmartMed_Device"           // Must match app WIFI_CONFIG.SSID
#define AP_PASSWORD "smartmed123"            // Must match app WIFI_CONFIG.PASSWORD

#define BLE_DEVICE_NAME "SmartMed"           // Must match app BLE_CONFIG.DEVICE_NAME
#define SERVICE_UUID "0000ffe0-0000-1000-8000-00805f9b34fb"
#define CHARACTERISTIC_UUID "0000ffe1-0000-1000-8000-00805f9b34fb"
```

**⚠️ Important:** These values MUST match exactly between app and firmware!

---

## 🛠️ Troubleshooting

### WiFi Direct Issues

**Problem:** Can't find "SmartMed_Device" network
- ✅ Check ESP32 is powered on
- ✅ Verify Serial Monitor shows "AP IP address: 192.168.4.1"
- ✅ Make sure WiFi is enabled on phone
- ✅ Try restarting ESP32

**Problem:** Connected to WiFi but app says "Connection Failed"
- ✅ Verify you're connected to "SmartMed_Device" network
- ✅ Check phone IP is 192.168.4.x
- ✅ Try pinging 192.168.4.1 from terminal
- ✅ Check ESP32 Serial Monitor for HTTP requests

**Problem:** Phone loses internet after connecting
- ✅ This is normal! Phone is on ESP32's local network
- ✅ Solution: Use Bluetooth for basic features when you need internet
- ✅ Or disconnect WiFi after managing schedules

### Bluetooth Issues

**Problem:** Can't find "SmartMed" device
- ✅ Check Bluetooth is enabled on phone
- ✅ Grant Location permission (Android requirement for BLE)
- ✅ Verify ESP32 Serial Monitor shows "BLE initialized and advertising"
- ✅ Try scanning again (10 second scan window)

**Problem:** Connected but commands don't work
- ✅ Check Serial Monitor for "BLE Received: ..." messages
- ✅ Verify JSON format is correct
- ✅ Try disconnecting and reconnecting
- ✅ Restart ESP32

**Problem:** "Schedules only available via WiFi Direct" error
- ✅ This is correct! Switch to WiFi Direct for full features
- ✅ Bluetooth only supports add/toggle schedules, not view/delete

---

## 📊 Data Flow Diagrams

### WiFi Direct Data Flow
```
[Mobile App]
    ↓ HTTP POST /api/schedules
    ↓ {"hour": 8, "minute": 0, "interval": 12}
    ↓
[ESP32 HTTP Server]
    ↓ server.on("/api/schedules", HTTP_POST, handleAddSchedule)
    ↓ deserializeJson(doc, server.arg("plain"))
    ↓ addSchedule(hour, minute, interval, name)
    ↓ Save to Preferences (EEPROM)
    ↓
[ESP32 Storage]
    ↓ schedules[scheduleCount++] = newSchedule
    ↓ preferences.putBytes("schedules", schedules, size)
    ↓
[HTTP Response]
    ↑ {"success": true}
    ↑ server.send(200, "application/json", response)
    ↑
[Mobile App]
    ✅ Success notification
```

### Bluetooth Data Flow
```
[Mobile App]
    ↓ BLE Write Characteristic
    ↓ {"action": "dispense"}
    ↓
[ESP32 BLE GATT Server]
    ↓ onWrite(BLECharacteristic *pCharacteristic)
    ↓ handleBLECommand(value.c_str())
    ↓ deserializeJson(doc, command)
    ↓
[Dispensing Logic]
    ↓ deviceState = ALARM_TRIGGERED
    ↓ alarmActive = true
    ↓
[BLE Notification]
    ↑ {"success": true}
    ↑ pCharacteristic->setValue(responseStr.c_str())
    ↑ pCharacteristic->notify()
    ↑
[Mobile App]
    ✅ Dispense started
```

---

## 🔐 Security Considerations

### WiFi Direct
- ✅ Password-protected WiFi AP (WPA2)
- ✅ Local network only (no internet exposure)
- ✅ No cloud data transmission
- ⚠️ Anyone with password can connect (use strong password in production)

### Bluetooth
- ✅ Short-range communication (~10-30 meters)
- ✅ Paired device authentication
- ✅ No data transmitted over internet
- ⚠️ BLE can be sniffed (encrypt sensitive data in production)

### Recommendations for Production
1. Change default passwords
2. Implement user authentication
3. Encrypt BLE characteristic data
4. Add HTTPS support for WiFi
5. Implement device pairing/bonding
6. Add rate limiting on API endpoints

---

## 📝 Testing Checklist

### WiFi Direct Testing
- [ ] ESP32 creates AP on boot
- [ ] Phone can see "SmartMed_Device" network
- [ ] Phone can connect with password
- [ ] Phone gets IP 192.168.4.x
- [ ] App can reach http://192.168.4.1/api/health
- [ ] All API endpoints respond correctly
- [ ] Schedules persist after ESP32 restart
- [ ] Manual dispense works
- [ ] Battery status updates

### Bluetooth Testing
- [ ] ESP32 starts BLE advertising on boot
- [ ] App can scan and find "SmartMed" device
- [ ] App can connect via BLE
- [ ] App can discover services/characteristics
- [ ] Manual dispense command works
- [ ] Add schedule command works
- [ ] Toggle schedule command works
- [ ] Get status command returns data
- [ ] BLE disconnect callback works

### Connection Switching Testing
- [ ] Connecting WiFi disconnects BLE
- [ ] Connecting BLE disconnects WiFi
- [ ] App shows correct connection status
- [ ] Feature availability updates correctly
- [ ] WiFi-only features show helpful error on BLE
- [ ] Logger captures all connection events

---

## 🚀 Quick Start Commands

### Upload Firmware to ESP32
```bash
cd esp32-firmware
platformio run --target upload
platformio device monitor  # View serial output
```

### Build and Run Mobile App
```bash
cd mobile-app/SmartMedApp
npm install
npx react-native run-android  # For Android
# or
npx react-native run-ios      # For iOS
```

### Test Connection (from terminal)

**WiFi Direct:**
```bash
# Connect phone to SmartMed_Device WiFi first!
curl http://192.168.4.1/api/health
# Should return: {"status":"ok"}

curl http://192.168.4.1/api/status
# Should return device status JSON
```

**Bluetooth:**
```bash
# Use BLE scanning app like "nRF Connect" or "LightBlue"
# Scan for "SmartMed" device
# Connect and discover services
# Write to characteristic: {"action":"getStatus"}
```

---

## 📚 Additional Resources

- [ESP32 WiFi AP Mode Documentation](https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-guides/wifi.html#wi-fi-ap-mode)
- [ESP32 BLE Documentation](https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-reference/bluetooth/index.html)
- [React Native BLE PLX Library](https://github.com/dotintent/react-native-ble-plx)
- [WebServer Library for ESP32](https://github.com/espressif/arduino-esp32/tree/master/libraries/WebServer)

---

**Last Updated:** December 7, 2025
**Firmware Version:** 1.0.0
**App Version:** 1.0.0
