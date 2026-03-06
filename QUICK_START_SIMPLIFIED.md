# ⚡ SmartMed Quick Start Guide - Simplified Setup

**Time to working device: ~30 minutes**

---

## 🎯 What You're Building

A **medication reminder** that:
- Rings an alarm at scheduled times ⏰
- Automatically dispenses pills 💊
- Controlled via mobile app 📱
- Works offline (no internet) 🔌
- Runs on battery (portable) 🔋

---

## 📦 What You Need

### Hardware Checklist
```
☐ ESP32 DevKit Board
☐ SG90 Servo Motor (or similar)
☐ Passive Buzzer (5V)
☐ Breadboard
☐ Jumper Wires (M-M, ~15 wires)
☐ Micro USB Cable
☐ Computer (for programming)

Optional:
☐ 18650 Battery + Holder
☐ TP4056 Charging Module
☐ 2x 10kΩ Resistors
```

### Software Checklist
```
☐ VS Code installed
☐ PlatformIO extension installed
☐ Node.js installed (for mobile app)
☐ React Native environment setup
```

---

## 🚀 Step-by-Step Setup

### Phase 1: Wire Hardware (15 min)

#### 1. Connect Servo Motor
```
Servo Red Wire    → ESP32 5V
Servo Brown Wire  → ESP32 GND
Servo Orange Wire → ESP32 GPIO 18
```

#### 2. Connect Buzzer
```
Buzzer (+) → ESP32 GPIO 19
Buzzer (-) → ESP32 GND
```

#### 3. Power Check
```
Connect ESP32 to computer via USB
✓ Power LED on ESP32 should light up
```

**📸 Photo Time:** Take a picture of your wiring for reference!

**✅ Checkpoint:** You should have 5 wires total (3 servo + 2 buzzer)

---

### Phase 2: Flash Firmware (10 min)

#### 1. Open Project
```bash
cd smartmed/esp32-firmware
code .
```

#### 2. Install Dependencies
PlatformIO will auto-detect and install when you open the folder.

#### 3. Upload Firmware
- Click **PlatformIO icon** in VS Code sidebar
- Under "PROJECT TASKS" → "esp32dev"
- Click **"Upload"**
- Wait ~2 minutes for compilation and upload

#### 4. Open Serial Monitor
- Click **"Monitor"** in PlatformIO tasks
- Set baud rate: **115200**
- Press **ESP32 reset button**

**Expected Output:**
```
SmartMed Dispenser Starting...
Pins initialized (Simplified - No sensors)
[WiFi] AP SSID: SmartMed_Device
[WiFi] AP IP: 192.168.4.1
[BLE] Device name: SmartMed
SmartMed Dispenser Ready!
```

**✅ Checkpoint:** If you see "SmartMed Dispenser Ready!" - you're good! 🎉

---

### Phase 3: Test Hardware (5 min)

Type these commands in Serial Monitor:

#### Test 1: Servo
```
TEST_SERVO
```
**Expected:** Servo rotates through 6 positions (0°, 60°, 120°, 180°, etc.)

#### Test 2: Buzzer
```
TEST_BUZZER
```
**Expected:** Buzzer beeps 3 times

#### Test 3: Battery (if installed)
```
TEST_BATTERY
```
**Expected:** Shows voltage and percentage

#### Test 4: Get Help
```
HELP
```
**Expected:** Shows all available commands

**✅ Checkpoint:** All tests passed? Hardware is working! 🎊

---

### Phase 4: Connect Mobile App (Optional - 15 min)

#### 1. Install App Dependencies
```bash
cd smartmed/mobile-app/SmartMedApp
npm install
```

#### 2. Start Metro Bundler
```bash
npm start
```

#### 3. Run on Android
```bash
npm run android
```

#### 4. Connect to Device
1. Open SmartMed app
2. Go to **Connection** tab
3. Choose **WiFi Direct**
4. Phone will prompt to connect to "SmartMed_Device"
5. Password: `smartmed123`
6. App should show "✅ Connected"

**✅ Checkpoint:** App shows device status? You're done! 🚀

---

## 🧪 Quick Test Sequence

Once app is connected:

1. **Add a Schedule**
   - Tap "Add Schedule"
   - Set time (e.g., 2 minutes from now)
   - Name: "Test Med"
   - Save

2. **Wait for Alarm**
   - Alarm should ring at scheduled time
   - Servo automatically dispenses after 30 seconds
   - OR tap "Dispense Now" in app

3. **Confirm in App**
   - Tap "I took my medicine"
   - Alarm stops
   - Schedule logs the event

**🎉 Success!** Your SmartMed is working!

---

## 🔍 Troubleshooting

### Problem: ESP32 won't flash
**Solution:**
- Hold **BOOT** button on ESP32 while clicking Upload
- Try different USB cable
- Check USB port in Device Manager (should show COM port)

### Problem: Servo doesn't move
**Solution:**
- Check 5V connection (red wire)
- Verify GPIO 18 connection (orange wire)
- Try external 5V power supply (USB might be weak)

### Problem: Buzzer is silent
**Solution:**
- Make sure it's a **PASSIVE** buzzer (not active)
- Check polarity (+ to GPIO 19)
- Try different buzzer

### Problem: App won't connect via WiFi
**Solution:**
- Check Serial Monitor shows "AP IP: 192.168.4.1"
- Phone WiFi settings should show "SmartMed_Device" network
- Disable mobile data while connecting
- Try forgetting network and reconnecting

---

## 📚 Next Steps

### Basic Usage
1. **Set Daily Schedules** - Add your medication times
2. **Enable Alarms** - Toggle schedules on/off
3. **Monitor Battery** - Check battery level regularly
4. **Test Regularly** - Run manual dispense weekly

### Advanced Features
1. **Customize Alarm Duration** - Edit `ALARM_DURATION` in config.h
2. **Adjust Servo Angles** - Modify `DISPENSE_POSITION` for your disk
3. **Add More Slots** - Change `SLOTS_COUNT` (default: 6)
4. **Battery Monitoring** - Add voltage divider circuit

### Build Physical Enclosure
1. **Design Pill Disk** - 3D print or laser cut
2. **Create Enclosure** - Box to hold electronics
3. **Mount Components** - Secure servo, buzzer, ESP32
4. **Add Labels** - Mark slots (Morning, Noon, Evening, etc.)

---

## 📖 Full Documentation

For detailed guides, see:

| Document | Purpose | Time |
|----------|---------|------|
| [WIRING_SIMPLIFIED.md](WIRING_SIMPLIFIED.md) | Detailed wiring diagrams | 5 min read |
| [ESP32_SETUP_GUIDE.md](ESP32_SETUP_GUIDE.md) | Complete setup guide | 15 min read |
| [HARDWARE_SIMPLIFICATION_SUMMARY.md](HARDWARE_SIMPLIFICATION_SUMMARY.md) | What changed & why | 5 min read |
| [TROUBLESHOOTING_QUICK_GUIDE.md](TROUBLESHOOTING_QUICK_GUIDE.md) | Problem solving | As needed |
| [mobile-app/SmartMedApp/README.md](mobile-app/SmartMedApp/README.md) | App setup | 10 min read |

---

## ⏱️ Time Breakdown

- **Wiring:** 15 minutes
- **Firmware Upload:** 10 minutes
- **Testing:** 5 minutes
- **App Setup:** 15 minutes (optional)

**Total:** ~30 minutes to working hardware, ~45 minutes with app

---

## ✅ Final Checklist

Before daily use:

- [ ] All wires securely connected
- [ ] Servo moves smoothly
- [ ] Buzzer is audible
- [ ] Battery charged (if using battery)
- [ ] App connects successfully
- [ ] Test schedule triggers alarm
- [ ] Manual dispense works
- [ ] Pills fit in dispenser mechanism

---

## 🆘 Need Help?

1. **Check Serial Monitor** - Most issues show error messages
2. **Read TROUBLESHOOTING_QUICK_GUIDE.md** - Common problems & fixes
3. **Test Components Individually** - Use TEST_SERVO, TEST_BUZZER commands
4. **Review Wiring** - Compare with WIRING_SIMPLIFIED.md diagrams
5. **Ask for Help** - Open GitHub issue with Serial Monitor output

---

## 🎓 Tips for Success

1. **Start Simple** - Get basic hardware working first
2. **Test Often** - Use Serial commands frequently
3. **Document Changes** - Take photos of wiring
4. **Use Quality Wires** - Bad connections cause 80% of issues
5. **Check Power** - Many problems are just power-related
6. **Read Serial Output** - ESP32 tells you what's wrong
7. **Be Patient** - First upload takes longest (dependencies download)

---

## 🌟 You're All Set!

Your SmartMed is ready to help with medication adherence! 

**Remember:** This is a **reminder system**, not a medical device. Always follow your doctor's instructions for medication.

---

**Document Version:** Quick Start v1.0 (Simplified Setup)  
**Last Updated:** January 2026  
**Estimated Success Rate:** 95% (if following instructions carefully)

Happy building! 🚀💊
