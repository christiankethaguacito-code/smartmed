# Mock Mode Toggle - User Guide

## Overview
The mock mode toggle allows you to switch between using real ESP32 hardware and simulated (mock) data for development and testing purposes.

## How to Use Mock Mode

### 1. **Access Developer Options**
- Open the SmartMed app
- Navigate to **Settings** → **Developer Options**
- You'll see the **Mock Mode** toggle at the top

### 2. **Toggle Mock Mode**
- **Enable Mock Mode**: Tap the toggle to ON (green)
  - The app will use simulated ESP32 device data
  - No real hardware connection required
  - Perfect for UI testing and development
  
- **Disable Mock Mode**: Tap the toggle to OFF (gray)
  - The app will attempt to connect to real ESP32 hardware
  - Requires physical ESP32 device nearby
  - Uses actual Bluetooth/WiFi connections

### 3. **App Restart**
- After toggling, the app will show a confirmation dialog
- The setting is saved immediately to AsyncStorage
- Current implementation updates the mode dynamically
- For best results, you may want to restart the app manually

## Mock Mode Features

### Available in Developer Options:

#### 1. **Reset Mock Data**
- Resets all mock schedules to default values
- Restores default battery level (85%)
- Restores default signal strength (72%)
- Resets WiFi connection status

#### 2. **Set Battery Level**
- Simulate different battery levels (0-100%)
- Useful for testing battery-related UI
- Default: 85%

#### 3. **Set Signal Strength**
- Simulate WiFi signal strength (0-100%)
- Test connection quality indicators
- Default: 72%

## Default Mock Data

When mock mode is enabled, you'll see:

### Schedules (4 default):
1. **Morning Pills** (8:00 AM)
   - Aspirin 81mg
   - Vitamin D 1000IU
   - Days: Mon, Wed, Fri
   - Status: Enabled

2. **Evening Pills** (8:00 PM)
   - Omega-3 500mg
   - Days: All days
   - Status: Enabled

3. **Blood Pressure** (9:00 AM)
   - Lisinopril 10mg
   - Days: All days
   - Status: Enabled

4. **Before Bed** (10:00 PM)
   - Melatonin 3mg
   - Days: All days
   - Status: Disabled

### Device Status:
- **WiFi**: Connected
- **Battery**: 85%
- **Signal**: 72%
- **Device**: Mock ESP32 Device

## Technical Details

### How It Works

1. **AsyncStorage Persistence**
   - Mock mode preference is saved to `@smartmed_mock_mode`
   - Persists across app restarts
   - Retrieved on app launch

2. **Dynamic Mode Switching**
   ```typescript
   // MockDeviceService.ts
   export async function getMockMode(): Promise<boolean>
   export async function setMockMode(enabled: boolean): Promise<void>
   ```

3. **Service Layer**
   - `DeviceService` checks `MOCK_MODE()` before each operation
   - If mock mode: uses `MockDeviceService`
   - If real mode: uses `HTTPService` or `BLEService`

### File Structure
```
src/
├── services/
│   ├── MockDeviceService.ts    # Mock data & functions
│   ├── DeviceService.ts        # Main proxy service
│   ├── HTTPService.ts          # Real WiFi connection
│   └── BLEService.ts           # Real Bluetooth connection
└── screens/
    └── DeveloperScreen.tsx     # UI for mock controls
```

## Benefits of Mock Mode

### For Developers:
✅ **No Hardware Required**: Test UI/UX without ESP32  
✅ **Faster Development**: No connection delays  
✅ **Controlled Testing**: Set exact battery/signal values  
✅ **Easy Debugging**: Predictable data for testing  

### For QA/Testing:
✅ **Automated Testing**: Run tests without hardware  
✅ **Edge Case Testing**: Simulate low battery, poor signal  
✅ **Regression Testing**: Consistent test data  
✅ **CI/CD Integration**: Mock mode in build pipelines  

## Troubleshooting

### Mock Mode Not Working?
1. Check Developer Options screen
2. Verify toggle is in correct position
3. Try restarting the app manually
4. Check console logs for errors

### Can't Connect to Real Device?
1. Disable mock mode first
2. Ensure ESP32 is powered on
3. Check Bluetooth/WiFi permissions
4. Verify device is in pairing mode

### Need to Reset Everything?
1. Enable mock mode
2. Tap "Reset Mock Data"
3. Battery, signal, and schedules reset to defaults

## Code Examples

### Check Current Mode
```typescript
import {getMockMode} from '../services/MockDeviceService';

const isMockEnabled = await getMockMode();
console.log('Mock mode:', isMockEnabled ? 'ON' : 'OFF');
```

### Toggle Mode Programmatically
```typescript
import {setMockMode} from '../services/MockDeviceService';

// Enable mock mode
await setMockMode(true);

// Disable mock mode
await setMockMode(false);
```

### Control Mock Data
```typescript
import MockDeviceService from '../services/MockDeviceService';

// Set battery to 25% (low battery warning)
MockDeviceService.setMockBatteryLevel(25);

// Set signal to 10% (poor connection)
MockDeviceService.setMockSignalStrength(10);

// Reset everything to defaults
MockDeviceService.resetMockData();
```

## Best Practices

1. **Development**: Keep mock mode ON for UI work
2. **Hardware Testing**: Turn mock mode OFF
3. **Demos**: Use mock mode with high battery/signal for presentations
4. **Bug Reports**: Always mention if issue occurs in mock or real mode
5. **Before Release**: Test with mock mode OFF to verify real hardware works

## Version History

- **v1.0** (Current): Full AsyncStorage implementation with dynamic toggle
  - Real-time mode switching
  - Persistent preferences
  - Developer controls for battery/signal/reset
  - No app restart required (settings saved immediately)

---

**Note**: Mock mode is for development/testing only. End users won't see Developer Options in production builds.
