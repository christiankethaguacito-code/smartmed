# SmartMed API Reference

## Quick Reference Card

### Base URL
```
WiFi Direct: http://192.168.4.1
```

---

## HTTP API Endpoints

### Health & Status

#### Check Connection Health
```http
GET /api/health
```
**Response:**
```json
{
  "status": "ok"
}
```

#### Get Device Status
```http
GET /api/status
```
**Response:**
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

---

### Schedule Management

#### Get All Schedules
```http
GET /api/schedules
```
**Response:**
```json
[
  {
    "id": 0,
    "enabled": true,
    "hour": 8,
    "minute": 0,
    "interval": 12,
    "name": "Morning Pills"
  },
  {
    "id": 1,
    "enabled": true,
    "hour": 20,
    "minute": 0,
    "interval": 0,
    "name": "Evening Pills"
  }
]
```

#### Add New Schedule
```http
POST /api/schedules
Content-Type: application/json

{
  "hour": 8,
  "minute": 0,
  "interval": 12,
  "name": "Morning Pills"
}
```
**Response:**
```json
{
  "success": true
}
```

#### Delete Specific Schedule
```http
DELETE /api/schedules
Content-Type: application/json

{
  "id": 0
}
```
**Response:**
```json
{
  "success": true
}
```

#### Clear All Schedules
```http
DELETE /schedules
```
**Response:**
```json
{
  "success": true
}
```

#### Toggle Schedule On/Off
```http
PUT /api/schedules/toggle
Content-Type: application/json

{
  "id": 0,
  "enabled": true
}
```
**Response:**
```json
{
  "success": true
}
```

---

### Dispensing

#### Manual Dispense
```http
POST /api/dispense
Content-Type: application/json

{
  "timestamp": 1234567890
}
```
**Response:**
```json
{
  "success": true,
  "message": "Dispensing started"
}
```

---

### Device Information

#### Get Battery Status
```http
GET /api/battery
```
**Response:**
```json
{
  "percentage": 85,
  "voltage": 3.7,
  "health": 85,
  "isCharging": false,
  "isLow": false
}
```

#### Get Device Info
```http
GET /api/device/info
```
**Response:**
```json
{
  "deviceName": "SmartMed Dispenser",
  "firmware": "1.0.0",
  "hardware": "ESP32",
  "serialNumber": "a1b2c3d4",
  "uptime": 3600,
  "freeHeap": 204800,
  "slots": 6
}
```

#### Get WiFi Signal Strength
```http
GET /api/signal
```
**Response:**
```json
{
  "strength": 85,
  "rssi": -40,
  "quality": "Excellent"
}
```

---

### Testing & Maintenance

#### Test Device Components
```http
POST /api/test
Content-Type: application/json

{
  "type": "alarm"
}
```
**Types:** `alarm` | `servo`

**Response:**
```json
{
  "success": true
}
```

#### Check Firmware Version
```http
GET /api/firmware
```
**Response:**
```json
{
  "currentVersion": "1.0.0",
  "latestVersion": "1.0.0",
  "updateAvailable": false,
  "releaseNotes": "Initial release"
}
```

---

## BLE Protocol

### Service & Characteristic UUIDs
```
Service UUID:        0000ffe0-0000-1000-8000-00805f9b34fb
Characteristic UUID: 0000ffe1-0000-1000-8000-00805f9b34fb
```

### Commands (JSON via BLE Write)

#### Get Status
```json
{
  "action": "getStatus"
}
```
**Response (via Notification):**
```json
{
  "state": 0,
  "battery": 85,
  "scheduleCount": 3,
  "alarmActive": false
}
```

#### Manual Dispense
```json
{
  "action": "dispense"
}
```
**Response:**
```json
{
  "success": true
}
```

#### Add Schedule
```json
{
  "action": "addSchedule",
  "hour": 8,
  "minute": 0,
  "interval": 12,
  "name": "Morning Pills"
}
```
**Response:**
```json
{
  "success": true
}
```

#### Toggle Schedule
```json
{
  "action": "toggleSchedule",
  "id": 0,
  "enabled": true
}
```
**Response:**
```json
{
  "success": true
}
```

---

## Error Responses

### HTTP Errors

**400 Bad Request**
```json
{
  "error": "Invalid JSON"
}
```

**404 Not Found**
```json
{
  "error": "Schedule not found"
}
```

**409 Conflict**
```json
{
  "error": "Device busy"
}
```

---

## State Codes

| Code | State | Description |
|------|-------|-------------|
| 0 | IDLE | Device is idle, ready for commands |
| 1 | ALARM_TRIGGERED | Alarm has been triggered |
| 2 | WAITING_FOR_HAND | Waiting for hand detection |
| 3 | DISPENSING | Currently dispensing pill |
| 4 | PILL_DROPPED | Pill has been dispensed |
| 5 | ERROR_STATE | Device error occurred |

---

## Feature Matrix

| Feature | WiFi Direct | Bluetooth |
|---------|-------------|-----------|
| Manual Dispense | ✅ | ✅ |
| Add Schedule | ✅ | ✅ |
| Toggle Schedule | ✅ | ✅ |
| View Schedules | ✅ | ❌ |
| Delete Schedule | ✅ | ❌ |
| Clear All Schedules | ✅ | ❌ |
| Battery Status | ✅ | ❌ |
| Device Info | ✅ | ❌ |
| Test Components | ✅ | ❌ |
| Firmware Check | ✅ | ❌ |
| Signal Strength | ✅ | ❌ |

---

## Code Examples

### JavaScript/TypeScript (WiFi Direct)

```typescript
// Add schedule
const response = await axios.post('http://192.168.4.1/api/schedules', {
  hour: 8,
  minute: 0,
  interval: 12,
  name: 'Morning Pills'
});

// Get all schedules
const schedules = await axios.get('http://192.168.4.1/api/schedules');
console.log(schedules.data);

// Manual dispense
await axios.post('http://192.168.4.1/api/dispense', {
  timestamp: Date.now()
});
```

### React Native (Bluetooth)

```typescript
// Connect to device
await bleManager.connectToDevice(deviceId);
await device.discoverAllServicesAndCharacteristics();

// Send dispense command
const command = JSON.stringify({ action: 'dispense' });
await device.writeCharacteristicWithResponseForService(
  SERVICE_UUID,
  CHARACTERISTIC_UUID,
  base64.encode(command)
);

// Listen for notifications
device.monitorCharacteristicForService(
  SERVICE_UUID,
  CHARACTERISTIC_UUID,
  (error, characteristic) => {
    if (characteristic?.value) {
      const response = JSON.parse(base64.decode(characteristic.value));
      console.log(response);
    }
  }
);
```

### Python (Testing)

```python
import requests

# WiFi Direct testing
BASE_URL = 'http://192.168.4.1/api'

# Health check
response = requests.get(f'{BASE_URL}/health')
print(response.json())  # {"status": "ok"}

# Get schedules
schedules = requests.get(f'{BASE_URL}/schedules')
print(schedules.json())

# Add schedule
new_schedule = {
    'hour': 8,
    'minute': 0,
    'interval': 12,
    'name': 'Morning Pills'
}
response = requests.post(f'{BASE_URL}/schedules', json=new_schedule)
print(response.json())  # {"success": true}
```

### cURL (Command Line)

```bash
# Health check
curl http://192.168.4.1/api/health

# Get status
curl http://192.168.4.1/api/status

# Add schedule
curl -X POST http://192.168.4.1/api/schedules \
  -H "Content-Type: application/json" \
  -d '{"hour":8,"minute":0,"interval":12,"name":"Morning Pills"}'

# Manual dispense
curl -X POST http://192.168.4.1/api/dispense \
  -H "Content-Type: application/json" \
  -d '{"timestamp":1234567890}'

# Get battery
curl http://192.168.4.1/api/battery

# Test alarm
curl -X POST http://192.168.4.1/api/test \
  -H "Content-Type: application/json" \
  -d '{"type":"alarm"}'
```

---

## Rate Limiting

Currently no rate limiting implemented. For production:
- Recommended: 100 requests per minute per client
- Burst: 10 requests per second
- Implement on ESP32 to prevent DoS

---

## CORS Support

All endpoints support CORS with:
```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: Content-Type
```

---

**Version:** 1.0.0  
**Last Updated:** December 7, 2025
