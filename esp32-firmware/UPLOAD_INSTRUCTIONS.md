# ESP32 Upload Instructions

## Put ESP32 in Download/Boot Mode

Your ESP32 needs to enter download mode to receive new firmware.

### Method 1: Manual Boot Mode (REQUIRED if auto-reset fails)
1. **Locate the BOOT button** on your ESP32 DevKit (may be labeled "BOOT", "IO0", or "FLASH")
2. **Locate the EN/RST button** (may be labeled "EN", "RST", or "RESET")
3. **Follow these steps in order:**
   - Hold down the **BOOT** button
   - While holding BOOT, press and release the **EN/RST** button
   - Release the **BOOT** button
4. The ESP32 is now in download mode - upload immediately

### Method 2: Auto-Reset (might work)
Some ESP32 boards auto-reset during upload. Just run the upload command and it may work automatically.

## Upload Commands

### Using PlatformIO (Current Method)
```powershell
cd "C:\Users\USER\OneDrive\Desktop\smartmed\esp32-firmware"
$env:Path += ";$env:USERPROFILE\.platformio\penv\Scripts"
platformio run --target upload
```

### Monitor Serial Output After Upload
```powershell
platformio device monitor --baud 115200
```

Or press Ctrl+Shift+P in VS Code and type "PlatformIO: Serial Monitor"

## What You'll See

After successful upload, the Serial Monitor will show:
```
=== SmartMed Servo Test ===
Testing servo on GPIO 18
Make sure servo is wired:
  RED wire    -> 5V
  BROWN wire  -> GND
  ORANGE wire -> GPIO 18
========================

Servo initialized. Starting rotation test...

Slot 0 -> 0°
Slot 1 -> 60°
Slot 2 -> 120°
Slot 3 -> 180°
Slot 4 -> 240°
Slot 5 -> 300°
Returning to home (0°)

Test cycle complete. Repeating...
```

## Troubleshooting

### Error: "Failed to connect" or "Wrong boot mode"
- **Solution:** Use Manual Boot Mode (Method 1 above)
- Make sure USB cable is connected
- Try a different USB cable (must support data, not just power)
- Check that COM5 is the correct port

### Error: "Permission denied" or "Port busy"
- Close Arduino IDE Serial Monitor if open
- Close any other serial terminal programs
- Unplug and replug the ESP32

### No servo movement
- Check wiring: RED→5V, BROWN→GND, ORANGE→GPIO18
- Try external 5V power supply for servo
- Make sure servo is not damaged

## Next Steps

1. ✅ Upload servo test code
2. ✅ Verify servo rotates through all 6 positions
3. ✅ Wire and test buzzer
4. ✅ Upload full SmartMed firmware (restore from main.cpp.backup)
5. ✅ Test complete system
