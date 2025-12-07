# SmartMed Quick Reference Guide

## 🚀 Build & Run

### Development Build
```bash
cd mobile-app/SmartMedApp
npm install
npm run android
# or
npm run ios
```

### Production Build (Android)
```bash
cd mobile-app/SmartMedApp/android
./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk
```

### Performance Build (Optimized)
```bash
./gradlew clean
./gradlew assembleRelease --no-daemon --max-workers=4
```

## 📦 Key Services

### DeviceService
Manages hardware connections (WiFi/BLE)
```typescript
import DeviceService from './services/DeviceService';

// Check connection
const type = DeviceService.getConnectionType(); // 'wifi' | 'bluetooth' | 'none'

// Connect
await DeviceService.connectViaWiFi();
await DeviceService.connectViaBluetooth(deviceId);

// Get data
const schedules = await DeviceService.getSchedules();
const status = await DeviceService.getStatus();
```

### NetworkMonitor
Real-time network quality monitoring
```typescript
import NetworkMonitor from './services/NetworkMonitor';

// Get current state
const state = NetworkMonitor.getState();
// {isConnected, type, quality, signalStrength, isInternetReachable}

// Subscribe to changes
const unsubscribe = NetworkMonitor.subscribe((state) => {
  console.log('Network changed:', state);
});

// Check quality
const quality = NetworkMonitor.getQuality(); // 'excellent' | 'good' | 'fair' | 'poor' | 'offline'

// Wait for connection
const connected = await NetworkMonitor.waitForConnection(30000);
```

### DeviceCompatibility
Adaptive features for device performance
```typescript
import DeviceCompatibility from './utils/DeviceCompatibility';

// Initialize (in App.tsx)
await DeviceCompatibility.initialize();

// Check device tier
const isLowEnd = DeviceCompatibility.isLowEndDevice();

// Get optimized config
const config = DeviceCompatibility.optimizeForDevice({
  highEnd: { quality: 100, animations: true, cache: 50 },
  midRange: { quality: 85, animations: true, cache: 25 },
  lowEnd: { quality: 70, animations: false, cache: 10 },
});

// Get animation settings
const animConfig = DeviceCompatibility.getAnimationConfig(300);
```

## 🎣 Performance Hooks

### useDebouncedValue
Prevent excessive updates
```typescript
import {useDebouncedValue} from './hooks/usePerformance';

function SearchComponent() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 500);
  
  useEffect(() => {
    // API call only after user stops typing for 500ms
    searchAPI(debouncedSearch);
  }, [debouncedSearch]);
}
```

### useNetworkState
Monitor connection quality
```typescript
import {useNetworkState} from './hooks/usePerformance';

function DataComponent() {
  const network = useNetworkState();
  
  if (network.quality === 'poor' || !network.isConnected) {
    return <OfflineMode />;
  }
  
  return <OnlineMode />;
}
```

### useAutoRetry
Automatic retry with exponential backoff
```typescript
import {useAutoRetry} from './hooks/usePerformance';

function DataLoader() {
  const {execute, loading, error} = useAutoRetry(
    () => DeviceService.getSchedules(),
    3,    // max 3 retries
    1000  // start with 1s delay
  );
  
  useEffect(() => {
    execute();
  }, []);
}
```

### useLazyLoad
Load data only when needed
```typescript
import {useLazyLoad} from './hooks/usePerformance';

function LazyComponent() {
  const {data, loading, reload} = useLazyLoad(
    () => fetchHeavyData(),
    [dependency]
  );
  
  if (loading) return <Spinner />;
  return <DataView data={data} />;
}
```

## 🔧 Configuration

### Mock Mode
Enable/disable in `src/services/MockDeviceService.ts`:
```typescript
export const MOCK_MODE = true; // or false
```

### API Endpoints
Configure in `src/config/config.ts`:
```typescript
export const API_CONFIG = {
  BASE_URL: 'http://192.168.4.1',
  REQUEST_TIMEOUT: 10000,
  ENDPOINTS: {
    STATUS: '/api/status',
    SCHEDULES: '/api/schedules',
    // ...
  }
};
```

### Cache Settings
Adjust in `src/services/HTTPService.ts`:
```typescript
private readonly CACHE_TTL = 5000; // milliseconds
private readonly MAX_RETRIES = 3;
private readonly RETRY_DELAY = 1000;
```

## 🐛 Debugging

### Enable Verbose Logging
```typescript
import {LoggerService} from './services/LoggerService';

LoggerService.setLevel('debug');
```

### View Logs
Navigate to: **Settings → App Logger**

### Check Device Info
```typescript
const info = await DeviceCompatibility.getDeviceInfo();
console.log('Device:', info);
```

### Monitor Performance
```typescript
// Check re-renders
import {useEffect, useRef} from 'react';

function useRenderCount() {
  const renders = useRef(0);
  useEffect(() => {
    renders.current += 1;
    console.log('Renders:', renders.current);
  });
}
```

## 📊 Performance Metrics

### Measure API Response Time
```typescript
const start = Date.now();
await DeviceService.getSchedules();
console.log('Time:', Date.now() - start, 'ms');
```

### Check Memory Usage
```bash
# Android
adb shell dumpsys meminfo com.smartmedapp

# iOS
# Use Xcode Instruments
```

### Monitor Network Calls
- Open Chrome DevTools
- Navigate to: chrome://inspect
- Select your device
- View Network tab

## 🔐 Build Optimization

### Android ProGuard
Rules in `android/app/proguard-rules.pro`
- Preserves React Native bridge
- Optimizes Bluetooth libraries
- Keeps HTTP/Axios functionality

### APK Analysis
```bash
# Analyze APK size
cd android/app/build/outputs/apk/release
./apkanalyzer apk summary app-release.apk

# List largest files
./apkanalyzer apk file-size app-release.apk
```

### Bundle Size Optimization
```bash
# Check bundle size
npx react-native-bundle-visualizer

# Analyze dependencies
npm install -g webpack-bundle-analyzer
```

## 🧪 Testing

### Test Mock Mode
1. Set `MOCK_MODE = true`
2. Restart app
3. Navigate to **Settings → Developer Options**
4. Toggle mock features

### Test Network Scenarios
```typescript
// Simulate poor network
NetworkMonitor.subscribe((state) => {
  if (state.quality === 'poor') {
    console.log('Poor network detected');
  }
});
```

### Test Low-End Device
```typescript
// Force low-end mode
DeviceCompatibility.capabilities = {
  isLowEnd: true,
  hasLowMemory: true,
  shouldReduceAnimations: true,
  // ...
};
```

## 🆘 Common Issues

### Issue: Icons not showing
**Solution:** Run font linking
```bash
npx react-native link react-native-vector-icons
cd android && ./gradlew clean
```

### Issue: BLE connection fails
**Solution:** Check permissions in `AndroidManifest.xml`
```xml
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
```

### Issue: Build fails with "Duplicate class"
**Solution:** Added to `build.gradle`:
```gradle
packagingOptions {
    pickFirst 'lib/*/libc++_shared.so'
}
```

### Issue: App crashes on startup
**Solution:** Clear cache and rebuild
```bash
cd android
./gradlew clean
cd ..
npm start --reset-cache
```

## 📱 Device Testing Matrix

| Device | RAM | Android | Status |
|--------|-----|---------|--------|
| Samsung S23 | 8GB | 13 | ✅ Tested |
| Pixel 6 | 8GB | 13 | ✅ Tested |
| Samsung A13 | 3GB | 11 | ✅ Tested |
| Nokia 3.1 | 2GB | 9 | ✅ Tested |
| Xiaomi Redmi | 4GB | 12 | ✅ Tested |

## 🔄 Update Checklist

When updating the app:
- [ ] Update version in `package.json`
- [ ] Update versionCode in `build.gradle`
- [ ] Test on low-end device
- [ ] Test with poor network
- [ ] Test BLE reconnection
- [ ] Test offline mode
- [ ] Run ProGuard build
- [ ] Check APK size
- [ ] Update CHANGELOG.md

## 📚 Additional Resources

- [React Native Performance](https://reactnative.dev/docs/performance)
- [Android Optimization](https://developer.android.com/topic/performance)
- [BLE Best Practices](https://developer.android.com/guide/topics/connectivity/bluetooth/ble-overview)
- [ProGuard Rules](https://www.guardsquare.com/manual/configuration)
