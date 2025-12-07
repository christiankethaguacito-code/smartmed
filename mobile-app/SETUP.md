# SmartMed Dispenser - Mobile App Setup Guide

## Prerequisites

- Node.js 16+ installed
- npm or yarn package manager
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)
- React Native CLI

## Installation

### 1. Install Dependencies

```bash
cd mobile-app
npm install
# or
yarn install
```

### 2. Android Setup

#### Install Android Studio
1. Download from https://developer.android.com/studio
2. Install Android SDK (API 31+)
3. Configure Android environment variables:

```bash
# Add to ~/.bashrc or ~/.zshrc (macOS/Linux) or System Environment Variables (Windows)
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/tools
export PATH=$PATH:$ANDROID_HOME/tools/bin
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

#### Android Permissions Setup
Add to `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.BLUETOOTH" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
```

### 3. iOS Setup (macOS only)

```bash
cd ios
pod install
cd ..
```

## Running the App

### Android

```bash
# Start Metro bundler
npm start

# In a new terminal, run Android
npm run android
```

### iOS

```bash
npm run ios
```

## Configuration

### WiFi Settings
Edit `src/config/config.ts`:

```typescript
export const WIFI_CONFIG = {
  SSID: 'SmartMed-Dispenser',  // Match ESP32 AP SSID
  PASSWORD: 'smartmed2025',     // Match ESP32 AP password
};
```

### API Endpoint
If ESP32 uses different IP:

```typescript
export const API_CONFIG = {
  DEVICE_IP: '192.168.4.1',  // Change if needed
  BASE_URL: 'http://192.168.4.1',
  // ...
};
```

## Building for Production

### Android APK

```bash
cd android
./gradlew assembleRelease
```

APK location: `android/app/build/outputs/apk/release/app-release.apk`

### iOS

1. Open `ios/SmartMedApp.xcworkspace` in Xcode
2. Select "Any iOS Device" or your connected iPhone
3. Product → Archive
4. Follow App Store distribution steps

## Troubleshooting

### Metro Bundler Issues

```bash
# Clear cache
npm start -- --reset-cache

# Clean build
cd android && ./gradlew clean && cd ..
```

### Bluetooth Permissions
If Bluetooth not working on Android 12+:
1. Go to app settings
2. Enable Location permission
3. Enable Bluetooth permissions

### WiFi Connection
1. Manually connect phone to "SmartMed-Dispenser" WiFi
2. Ignore "No internet" warning
3. Open app and tap "Connect WiFi"

## Development Tips

### Hot Reload
- Press `R` twice in terminal to reload
- Or shake device and select "Reload"

### Debug Menu
- Shake device to open debug menu
- Enable "Fast Refresh" for automatic reloading

### Chrome DevTools
1. Open debug menu
2. Select "Debug"
3. Open Chrome: chrome://inspect
4. Click "inspect" on your app

## App Features

### Home Screen
- Device connection status
- Battery level indicator
- Current device state
- Manual dispense button
- Quick access to schedules

### Schedule Screen
- View all medication schedules
- Add new schedules
- Clear all schedules
- Pull to refresh

### Add Schedule Screen
- Medication name input
- Time picker
- Interval selection (once daily, every X hours)
- Custom interval input

### Settings Screen
- Connection management
- Device testing (WiFi only)
  - Test alarm
  - Test servo
- Device information
- Help & support

### Device Connection Screen
- WiFi Direct connection guide
- Bluetooth connection
- Connection status indicators
- Instructions for each method

## Testing Connectivity

### Test WiFi Connection

1. Connect phone to SmartMed-Dispenser WiFi
2. Open browser, go to: http://192.168.4.1/status
3. Should see JSON response
4. If working, app will connect successfully

### Test Bluetooth

1. Enable Bluetooth on phone
2. Scan for devices (should see "SmartMed")
3. App handles connection automatically
4. Check Settings → Bluetooth for paired devices

## Common Issues

### Cannot connect to device
- Ensure ESP32 is powered on
- Check WiFi/Bluetooth is enabled on phone
- Verify correct WiFi password in ESP32 firmware
- Try restarting both device and phone

### Schedules not saving
- WiFi connection required for schedule management
- Check device status shows "Connected (wifi)"
- Verify schedules endpoint: http://192.168.4.1/schedules

### Manual dispense not working
- Any connection type works for dispensing
- Check device is in idle state
- Verify connection indicator is green

### Battery status not showing
- WiFi connection required (not available via Bluetooth)
- Check voltage divider circuit in ESP32
- Verify battery reading in serial monitor

## Performance Optimization

### Reduce App Size

```bash
cd android
./gradlew assembleRelease --stacktrace
```

Enable ProGuard in `android/app/build.gradle`:

```gradle
buildTypes {
    release {
        minifyEnabled true
        proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
    }
}
```

### Improve Startup Time
- Use Hermes engine (enabled by default)
- Reduce initial bundle size
- Lazy load screens

## Next Steps

1. **Customize Theme**: Edit colors in screen styles
2. **Add Notifications**: Integrate push notifications for medication reminders
3. **Cloud Sync**: Add backup/restore functionality
4. **Multi-language**: Implement i18n for localization
5. **Analytics**: Add usage tracking (privacy-conscious)

## Resources

- [React Native Docs](https://reactnative.dev/docs/getting-started)
- [React Navigation](https://reactnavigation.org/)
- [React Native BLE PLX](https://github.com/dotintent/react-native-ble-plx)
- [Axios Documentation](https://axios-http.com/docs/intro)

## Support

For issues:
1. Check console logs (Metro bundler)
2. Check device logs (`adb logcat` for Android)
3. Verify ESP32 serial output
4. Review API responses in network tab

---

**App Version**: 1.0.0  
**React Native**: 0.72.6  
**Minimum Android**: API 24 (Android 7.0)  
**Minimum iOS**: 13.0
