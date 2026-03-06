# SmartMed App-Firmware Compatibility Test Checklist

## 🔍 Pre-Testing Verification

### Configuration Sync Check

**✅ Step 1: Verify WiFi Credentials Match**

**In Firmware** (`esp32-firmware/src/config.h`):
```cpp
#define AP_SSID "SmartMed_Device"
#define AP_PASSWORD "smartmed123"
```

**In Mobile App** (`mobile-app/SmartMedApp/src/config/config.ts`):
```typescript
WIFI_DIRECT: {
  SSID: 'SmartMed_Device',
  PASSWORD: 'smartmed123',
  IP: '192.168.4.1',
  PORT: 80,
}
```

**Status:** [ ] MATCH | [ ] MISMATCH

---

**✅ Step 2: Verify BLE UUIDs Match**

**In Firmware** (`esp32-firmware/src/config.h`):
```cpp
#define BLE_DEVICE_NAME "SmartMed"
#define SERVICE_UUID        "0000ffe0-0000-1000-8000-00805f9b34fb"
#define CHARACTERISTIC_UUID "0000ffe1-0000-1000-8000-00805f9b34fb"
```

**In Mobile App** (`mobile-app/SmartMedApp/src/config/config.ts`):
```typescript
BLE: {
  DEVICE_NAME: 'SmartMed',
  SERVICE_UUID: '0000ffe0-0000-1000-8000-00805f9b34fb',
  CHARACTERISTIC_UUID: '0000ffe1-0000-1000-8000-00805f9b34fb',
}
```

**Status:** [ ] MATCH | [ ] MISMATCH

---

**✅ Step 3: Verify API Endpoints Match**

**In Firmware** (`esp32-firmware/src/communication.h`):
- `/api/health`
- `/api/status`
- `/api/schedules` (GET, POST, DELETE)
- `/api/dispense`
- `/api/battery`

**In Mobile App** (`mobile-app/SmartMedApp/src/services/HTTPService.ts`):
- Should call same endpoints with correct paths

**Status:** [ ] VERIFIED

---

## 📡 Connection Tests

### Test 1: WiFi Direct Discovery

| Step | Action | Expected Result | Status |
|------|--------|----------------|--------|
| 1.1 | Power on ESP32 | Serial shows "WiFi AP: SmartMed_Device" | [ ] |
| 1.2 | Open phone WiFi settings | See "SmartMed_Device" network | [ ] |
| 1.3 | Connect to network | Phone connects successfully | [ ] |
| 1.4 | Check phone IP | Phone gets 192.168.4.x address | [ ] |
| 1.5 | Open SmartMed app | App launches without errors | [ ] |
| 1.6 | Tap "Connect WiFi" | Connection established | [ ] |
| 1.7 | Check connection indicator | Green checkmark appears | [ ] |

**Notes:** _______________________________________

---

### Test 2: BLE Discovery

| Step | Action | Expected Result | Status |
|------|--------|----------------|--------|
| 2.1 | Enable phone Bluetooth | Bluetooth turns on | [ ] |
| 2.2 | Disconnect WiFi | Phone disconnects | [ ] |
| 2.3 | In app, tap "Scan for Devices" | Scan starts | [ ] |
| 2.4 | Wait for scan | "SmartMed" appears in list | [ ] |
| 2.5 | Tap "SmartMed" | Connection initiated | [ ] |
| 2.6 | Wait for pairing | Connection established | [ ] |
| 2.7 | Check connection indicator | Blue checkmark appears | [ ] |

**Notes:** _______________________________________

---

## 🔄 API Communication Tests

### Test 3: Health Check Endpoint

**Request:**
```http
GET http://192.168.4.1/api/health
```

**Expected Response:**
```json
{
  "status": "ok"
}
```

| What to Check | Expected | Actual | Status |
|---------------|----------|--------|--------|
| HTTP Status Code | 200 | _____ | [ ] |
| Response Time | < 200ms | _____ms | [ ] |
| JSON Format | Valid | _____ | [ ] |
| "status" field | "ok" | _____ | [ ] |

**ESP32 Serial Output:**
```
[HTTP] GET /api/health
[HTTP] Response: 200 OK
```

**Logs Match:** [ ] YES | [ ] NO

---

### Test 4: Get Status Endpoint

**Request:**
```http
GET http://192.168.4.1/api/status
```

**Expected Response:**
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

| Field | Type | Expected | Actual | Status |
|-------|------|----------|--------|--------|
| device | string | "SmartMed Dispenser" | _____ | [ ] |
| state | number | 0-5 | _____ | [ ] |
| alarmActive | boolean | true/false | _____ | [ ] |
| currentSlot | number | 0-5 | _____ | [ ] |
| battery | number | 0-100 | _____ | [ ] |
| connected | boolean | true | _____ | [ ] |
| scheduleCount | number | 0-10 | _____ | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

### Test 5: Get Schedules Endpoint

**Request:**
```http
GET http://192.168.4.1/api/schedules
```

**Expected Response (empty):**
```json
[]
```

**Expected Response (with schedules):**
```json
[
  {
    "id": 0,
    "enabled": true,
    "hour": 8,
    "minute": 0,
    "interval": 12,
    "name": "Morning Pills"
  }
]
```

| What to Check | Expected | Actual | Status |
|---------------|----------|--------|--------|
| Response Type | Array | _____ | [ ] |
| id field | number (0-9) | _____ | [ ] |
| enabled field | boolean | _____ | [ ] |
| hour field | number (0-23) | _____ | [ ] |
| minute field | number (0-59) | _____ | [ ] |
| interval field | number | _____ | [ ] |
| name field | string | _____ | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

### Test 6: Add Schedule Endpoint

**Request:**
```http
POST http://192.168.4.1/api/schedules
Content-Type: application/json

{
  "hour": 14,
  "minute": 30,
  "interval": 0,
  "name": "Test Medication"
}
```

**Expected Response:**
```json
{
  "success": true
}
```

| What to Check | Expected | Actual | Status |
|---------------|----------|--------|--------|
| HTTP Status | 200 | _____ | [ ] |
| success field | true | _____ | [ ] |
| Schedule saved | Persists after restart | _____ | [ ] |

**Verification:**
1. Restart ESP32
2. Call GET /api/schedules
3. Schedule should still exist

**Persistence Test:** [ ] PASS | [ ] FAIL

---

### Test 7: Delete Schedule Endpoint

**Request:**
```http
DELETE http://192.168.4.1/api/schedules
Content-Type: application/json

{
  "id": 0
}
```

**Expected Response:**
```json
{
  "success": true
}
```

| What to Check | Expected | Actual | Status |
|---------------|----------|--------|--------|
| HTTP Status | 200 | _____ | [ ] |
| success field | true | _____ | [ ] |
| Schedule removed | Not in GET /api/schedules | _____ | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

### Test 8: Manual Dispense Endpoint

**Request:**
```http
POST http://192.168.4.1/api/dispense
Content-Type: application/json

{
  "timestamp": 1735826400
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Dispensing started"
}
```

| What to Check | Expected | Actual | Status |
|---------------|----------|--------|--------|
| HTTP Status | 200 | _____ | [ ] |
| success field | true | _____ | [ ] |
| Buzzer sounds | Yes | _____ | [ ] |
| Servo moves | Yes | _____ | [ ] |
| App shows feedback | "Dispensing..." | _____ | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

### Test 9: Battery Status Endpoint

**Request:**
```http
GET http://192.168.4.1/api/battery
```

**Expected Response:**
```json
{
  "level": 85,
  "voltage": 4.05,
  "status": "good"
}
```

| Field | Type | Range | Actual | Status |
|-------|------|-------|--------|--------|
| level | number | 0-100 | _____ | [ ] |
| voltage | number | 3.0-4.2V | _____V | [ ] |
| status | string | good/low/critical | _____ | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

## 📱 Mobile App Feature Tests

### Test 10: Schedule Management UI

**Test: Add Schedule via App**

| Step | Action | Expected Result | Status |
|------|--------|----------------|--------|
| 10.1 | Tap "+" button | Add Schedule screen opens | [ ] |
| 10.2 | Select time 09:00 | Time picker shows | [ ] |
| 10.3 | Enter name "Morning Vitamin" | Name field accepts text | [ ] |
| 10.4 | Select interval "Every 12 hours" | Dropdown works | [ ] |
| 10.5 | Tap "Save" | Schedule created | [ ] |
| 10.6 | Check Schedule list | New schedule appears | [ ] |
| 10.7 | Check ESP32 Serial | Shows "Schedule added" | [ ] |

**App Shows:** [ ] Success message | [ ] Error message | [ ] Nothing

**ESP32 Received:** [ ] YES | [ ] NO

---

**Test: Edit Schedule via App**

| Step | Action | Expected Result | Status |
|------|--------|----------------|--------|
| 10.8 | Tap existing schedule | Edit screen opens | [ ] |
| 10.9 | Change time to 10:00 | Time updates | [ ] |
| 10.10 | Tap "Save" | Changes saved | [ ] |
| 10.11 | Verify in list | Shows new time | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

**Test: Delete Schedule via App**

| Step | Action | Expected Result | Status |
|------|--------|----------------|--------|
| 10.12 | Swipe schedule left | Delete button appears | [ ] |
| 10.13 | Tap "Delete" | Confirmation dialog | [ ] |
| 10.14 | Confirm deletion | Schedule removed | [ ] |
| 10.15 | Check ESP32 | Schedule deleted in memory | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

### Test 11: Manual Dispense Flow

**Test: Complete Dispense Cycle**

| Step | Action | Expected Result | Status |
|------|--------|----------------|--------|
| 11.1 | Tap "Dispense Now" | Button pressed | [ ] |
| 11.2 | App sends request | Shows "Dispensing..." | [ ] |
| 11.3 | ESP32 starts alarm | Buzzer sounds | [ ] |
| 11.4 | App shows prompt | "Place hand near device" | [ ] |
| 11.5 | Place hand near sensor | Servo activates | [ ] |
| 11.6 | Pill drops | Pill sensor detects | [ ] |
| 11.7 | Servo returns home | Completes cycle | [ ] |
| 11.8 | App updates | Shows "Success ✅" | [ ] |

**Total Time:** _____seconds (should be 10-15s)

**Status:** [ ] PASS | [ ] FAIL

---

### Test 12: Real-Time Status Updates

**Test: Status Polling**

| Step | Action | Expected Result | Status |
|------|--------|----------------|--------|
| 12.1 | Open Home screen | Status loads | [ ] |
| 12.2 | Check battery display | Shows percentage | [ ] |
| 12.3 | Check connection status | Shows "Connected" | [ ] |
| 12.4 | Trigger alarm on ESP32 | App shows "Alarm Active" | [ ] |
| 12.5 | Wait for auto-refresh | Updates within 5s | [ ] |

**Refresh Rate:** _____seconds

**Status:** [ ] PASS | [ ] FAIL

---

### Test 13: Error Handling

**Test: Connection Loss**

| Step | Action | Expected Result | Status |
|------|--------|----------------|--------|
| 13.1 | Connected to ESP32 | Normal operation | [ ] |
| 13.2 | Turn off ESP32 | App detects disconnect | [ ] |
| 13.3 | Check app status | Shows "Disconnected" | [ ] |
| 13.4 | Try to add schedule | Shows error message | [ ] |
| 13.5 | Turn on ESP32 | Auto-reconnect works | [ ] |

**Reconnection Time:** _____seconds

**Status:** [ ] PASS | [ ] FAIL

---

**Test: Network Timeout**

| Step | Action | Expected Result | Status |
|------|--------|----------------|--------|
| 13.6 | Send request to ESP32 | Normal response | [ ] |
| 13.7 | Disconnect WiFi mid-request | Timeout occurs | [ ] |
| 13.8 | Check app handling | Shows timeout error | [ ] |
| 13.9 | Error message | User-friendly text | [ ] |

**Timeout Duration:** _____seconds (should be ~10s)

**Status:** [ ] PASS | [ ] FAIL

---

## 🔋 Power & Performance Tests

### Test 14: Battery Monitoring

| Test Case | Expected | Actual | Status |
|-----------|----------|--------|--------|
| Full battery (4.2V) | 100% | _____% | [ ] |
| Mid battery (3.7V) | 50% | _____% | [ ] |
| Low battery (3.4V) | 20% | _____% | [ ] |
| App shows warning at 20% | Yes | _____ | [ ] |
| App shows critical at 10% | Yes | _____ | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

### Test 15: Response Time Performance

| Endpoint | Target | Actual | Status |
|----------|--------|--------|--------|
| /api/health | < 100ms | _____ms | [ ] |
| /api/status | < 200ms | _____ms | [ ] |
| /api/schedules (GET) | < 200ms | _____ms | [ ] |
| /api/schedules (POST) | < 300ms | _____ms | [ ] |
| /api/dispense | < 200ms | _____ms | [ ] |

**Overall Performance:** [ ] EXCELLENT | [ ] GOOD | [ ] NEEDS IMPROVEMENT

---

## 🔄 Persistence & Reliability Tests

### Test 16: Schedule Persistence

**Test Procedure:**
1. Add 3 schedules via app
2. Verify all show in app
3. Power off ESP32 completely
4. Wait 10 seconds
5. Power on ESP32
6. Reconnect app
7. Check schedules

| What to Check | Expected | Actual | Status |
|---------------|----------|--------|--------|
| Schedules count | 3 | _____ | [ ] |
| Schedule 1 data | Matches original | _____ | [ ] |
| Schedule 2 data | Matches original | _____ | [ ] |
| Schedule 3 data | Matches original | _____ | [ ] |
| Enabled states | Preserved | _____ | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

### Test 17: Memory Leak Test

**Test Procedure:**
1. Connect app to ESP32
2. Perform 50 API requests (mix of GET/POST/DELETE)
3. Monitor ESP32 Serial for memory stats

| Metric | Start | After 50 reqs | Status |
|--------|-------|---------------|--------|
| Free heap | _____ bytes | _____ bytes | [ ] |
| Largest block | _____ bytes | _____ bytes | [ ] |
| Memory leak | Should be < 1KB | _____KB | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

### Test 18: Concurrent Connection

**Test Procedure:**
1. Connect via WiFi on phone 1
2. Try to connect via WiFi on phone 2

| What to Check | Expected | Actual | Status |
|---------------|----------|--------|--------|
| Both connect | Yes | _____ | [ ] |
| API works on both | Yes | _____ | [ ] |
| No interference | Yes | _____ | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

## ⏰ Schedule Accuracy Tests

### Test 19: Scheduled Dispense Timing

**Test Procedure:**
1. Set schedule for exactly 5 minutes from now
2. Monitor when dispense triggers

| Metric | Target | Actual | Status |
|--------|--------|--------|--------|
| Trigger time accuracy | ± 5 seconds | _____ | [ ] |
| Alarm starts | Immediately | _____ | [ ] |
| App notification | Within 2s | _____ | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

### Test 20: Repeat Interval

**Test Procedure:**
1. Set schedule with 12-hour interval
2. Wait for first trigger
3. Wait for second trigger (12 hours later)

| Check | Expected | Actual | Status |
|-------|----------|--------|--------|
| First trigger | On time | _____ | [ ] |
| Second trigger | +12h ± 5s | _____ | [ ] |
| Third trigger | +24h ± 5s | _____ | [ ] |

**Status:** [ ] PASS | [ ] FAIL

---

## 📊 Final Compatibility Score

### Summary

| Category | Tests | Passed | Failed | Score |
|----------|-------|--------|--------|-------|
| Connection | 2 | _____ | _____ | _____% |
| API Communication | 7 | _____ | _____ | _____% |
| App Features | 4 | _____ | _____ | _____% |
| Power & Performance | 2 | _____ | _____ | _____% |
| Reliability | 3 | _____ | _____ | _____% |
| Scheduling | 2 | _____ | _____ | _____% |
| **TOTAL** | **20** | _____ | _____ | _____% |

### Compatibility Grade

- **90-100%**: ✅ Excellent - Production Ready
- **75-89%**: ⚠️ Good - Minor fixes needed
- **60-74%**: ⚠️ Fair - Several issues to address
- **< 60%**: ❌ Poor - Major compatibility problems

**Overall Grade:** _____

---

## 🐛 Issues Found

| # | Test | Issue Description | Severity | Resolution |
|---|------|------------------|----------|------------|
| 1 | _____ | _____ | High/Med/Low | _____ |
| 2 | _____ | _____ | High/Med/Low | _____ |
| 3 | _____ | _____ | High/Med/Low | _____ |

---

## ✅ Sign-Off

**Tested By:** _______________________

**Date:** _______________________

**Firmware Version:** _______________________

**App Version:** _______________________

**Hardware Revision:** _______________________

**Ready for Production:** [ ] YES | [ ] NO | [ ] WITH FIXES

**Notes:**
_________________________________________
_________________________________________
_________________________________________

