# 🚀 SmartMed ESP32 Hardware Setup - Master Guide

## 📚 Documentation Overview

This is your **master guide** for setting up the SmartMed ESP32 hardware. Below you'll find all the documentation organized by purpose.

---

## 🎯 Quick Navigation

### **For First-Time Setup:**
1. Start here: [WIRING_DIAGRAM.md](WIRING_DIAGRAM.md) - Build the hardware
2. Then follow: [ESP32_SETUP_GUIDE.md](ESP32_SETUP_GUIDE.md) - Flash and test
3. Finally run: [COMPATIBILITY_TEST_CHECKLIST.md](COMPATIBILITY_TEST_CHECKLIST.md) - Verify everything works

### **When Something Goes Wrong:**
→ [TROUBLESHOOTING_QUICK_GUIDE.md](TROUBLESHOOTING_QUICK_GUIDE.md)

### **For Reference:**
- [esp32-firmware/API_REFERENCE.md](esp32-firmware/API_REFERENCE.md) - All API endpoints
- [esp32-firmware/CONNECTION_GUIDE.md](esp32-firmware/CONNECTION_GUIDE.md) - WiFi & BLE details

---

## 📋 Step-by-Step Setup Plan

### Phase 1: Preparation (30 minutes)

**Goals:** Gather materials and understand the system

**Tasks:**
- [ ] Read [WIRING_DIAGRAM.md](WIRING_DIAGRAM.md) to understand connections
- [ ] Verify you have all components from Materials Checklist
- [ ] Install PlatformIO in VS Code
- [ ] Install React Native environment for mobile app (if not done)

**Deliverable:** All tools installed, components ready

---

### Phase 2: Hardware Assembly (1-2 hours)

**Goals:** Build the circuit on breadboard

**Tasks:**
- [ ] Follow wiring connections in [WIRING_DIAGRAM.md](WIRING_DIAGRAM.md)
- [ ] Use breadboard layout diagram as reference
- [ ] Double-check all connections against checklist
- [ ] Take photos for documentation
- [ ] Complete Pre-Power Checklist

**Deliverable:** Fully wired ESP32 on breadboard

**Validation:**
- No short circuits (test with multimeter)
- All components securely connected
- Polarity correct for all components

---

### Phase 3: Firmware Flashing (30 minutes)

**Goals:** Upload SmartMed firmware to ESP32

**Tasks:**
- [ ] Connect ESP32 to computer via USB
- [ ] Open `esp32-firmware` folder in VS Code/PlatformIO
- [ ] Review and customize `src/config.h` if needed
- [ ] Click "Upload" in PlatformIO
- [ ] Wait for successful flash
- [ ] Open Serial Monitor (115200 baud)
- [ ] Verify boot message appears

**Deliverable:** ESP32 running SmartMed firmware

**Expected Serial Output:**
```
SmartMed Dispenser Starting...
[WiFi] AP SSID: SmartMed_Device
[WiFi] AP IP: 192.168.4.1
[BLE] Device name: SmartMed
SmartMed Dispenser Ready!
```

**If Failed:** See [TROUBLESHOOTING_QUICK_GUIDE.md](TROUBLESHOOTING_QUICK_GUIDE.md) → "ESP32 Won't Flash"

---

### Phase 4: Hardware Testing (30 minutes)

**Goals:** Test each component individually

**Tasks:**
- [ ] Test 1: LED blinks on boot
- [ ] Test 2: Servo motor moves (command: `TEST_SERVO`)
- [ ] Test 3: Buzzer sounds (command: `TEST_BUZZER`)
- [ ] Test 4: IR sensor detects hand
- [ ] Test 5: Pill sensor detects objects
- [ ] Test 6: Battery monitoring reads voltage (if installed)

**Deliverable:** All hardware components verified working

**Use:** [ESP32_SETUP_GUIDE.md](ESP32_SETUP_GUIDE.md) Part 4: Hardware Testing

**If Any Test Fails:** See [TROUBLESHOOTING_QUICK_GUIDE.md](TROUBLESHOOTING_QUICK_GUIDE.md)

---

### Phase 5: Network Connection Testing (30 minutes)

**Goals:** Verify WiFi and BLE connectivity

**Tasks:**

**WiFi Direct:**
- [ ] Check ESP32 creates WiFi AP "SmartMed_Device"
- [ ] Connect phone to WiFi network
- [ ] Verify phone gets IP 192.168.4.x
- [ ] Open SmartMed app
- [ ] Connect app to device via WiFi
- [ ] Verify green "Connected" indicator

**Bluetooth LE:**
- [ ] Disconnect WiFi
- [ ] Enable phone Bluetooth
- [ ] Scan for "SmartMed" device
- [ ] Pair and connect
- [ ] Verify blue "Connected" indicator

**Deliverable:** Both connection methods working

**Use:** [ESP32_SETUP_GUIDE.md](ESP32_SETUP_GUIDE.md) Part 5: Mobile App Connection Testing

**If Connection Fails:** See [TROUBLESHOOTING_QUICK_GUIDE.md](TROUBLESHOOTING_QUICK_GUIDE.md) → Problems 2-3

---

### Phase 6: API Communication Testing (1 hour)

**Goals:** Verify app can communicate with ESP32

**Tasks:**
- [ ] Test health check endpoint (`/api/health`)
- [ ] Test status endpoint (`/api/status`)
- [ ] Test get schedules (`/api/schedules`)
- [ ] Test add schedule (POST to `/api/schedules`)
- [ ] Test delete schedule (DELETE)
- [ ] Test manual dispense (`/api/dispense`)
- [ ] Test battery status (`/api/battery`)

**Deliverable:** All API endpoints responding correctly

**Use:** [COMPATIBILITY_TEST_CHECKLIST.md](COMPATIBILITY_TEST_CHECKLIST.md) Tests 3-9

**Monitor:** ESP32 Serial Monitor for request/response logs

---

### Phase 7: Integration Testing (1-2 hours)

**Goals:** Test complete workflows end-to-end

**Tasks:**

**Test 1: Add Schedule via App**
- [ ] Open app, go to Schedule tab
- [ ] Add new schedule for future time
- [ ] Verify appears in list
- [ ] Check ESP32 Serial confirms save
- [ ] Restart ESP32, verify schedule persists

**Test 2: Manual Dispense**
- [ ] Tap "Dispense Now" in app
- [ ] Alarm sounds
- [ ] Place hand near IR sensor
- [ ] Servo rotates
- [ ] Pill sensor detects drop
- [ ] App shows success message

**Test 3: Scheduled Dispense**
- [ ] Set schedule for 2 minutes from now
- [ ] Wait for trigger time
- [ ] Verify alarm activates automatically
- [ ] Complete dispense cycle
- [ ] App updates status

**Deliverable:** Full system working end-to-end

**Use:** [ESP32_SETUP_GUIDE.md](ESP32_SETUP_GUIDE.md) Part 6: End-to-End Integration Testing

---

### Phase 8: Compatibility Validation (2 hours)

**Goals:** Complete comprehensive compatibility testing

**Tasks:**
- [ ] Run all 20 compatibility tests
- [ ] Document results in checklist
- [ ] Note any failures
- [ ] Fix critical issues
- [ ] Re-test failed items
- [ ] Calculate compatibility score

**Deliverable:** Completed compatibility test checklist with >90% pass rate

**Use:** [COMPATIBILITY_TEST_CHECKLIST.md](COMPATIBILITY_TEST_CHECKLIST.md) (full document)

**Target:** 90-100% compatibility score = Production ready

---

### Phase 9: Extended Testing (24+ hours)

**Goals:** Verify long-term stability and reliability

**Tasks:**
- [ ] Set up 3-4 schedules for next 24 hours
- [ ] Monitor all scheduled dispenses
- [ ] Check battery drain over time
- [ ] Verify no memory leaks (check Serial Monitor)
- [ ] Test WiFi reconnection after disconnect
- [ ] Test multiple dispense cycles
- [ ] Verify schedules remain accurate

**Deliverable:** System runs reliably for 24+ hours

**Monitoring:**
- Battery level decrease rate
- Memory usage stability
- Schedule timing accuracy (±5 seconds)
- Connection stability

---

### Phase 10: Production Preparation (varies)

**Goals:** Prepare for real-world deployment

**Tasks:**
- [ ] Assemble mechanical pill dispenser
- [ ] Mount all electronics in enclosure
- [ ] Install power switch
- [ ] Set up battery charging
- [ ] Label all components
- [ ] Create user instructions
- [ ] Test with actual pills/vitamins
- [ ] Calibrate sensors for real use
- [ ] Perform final safety check

**Deliverable:** Production-ready SmartMed device

**Optional Enhancements:**
- 3D print custom enclosure
- Add external power LED indicator
- Install charging port on enclosure
- Add reset button access
- Create mounting bracket

---

## 🎯 Success Criteria

### Hardware Assembly
✅ All components connected correctly
✅ No short circuits
✅ Secure connections
✅ Proper power distribution

### Firmware
✅ Uploads without errors
✅ Boots showing "Ready" message
✅ Creates WiFi AP successfully
✅ Advertises BLE device
✅ HTTP server responding

### Mobile App Integration
✅ Connects via WiFi Direct
✅ Connects via BLE
✅ All API endpoints work
✅ Real-time updates function
✅ Error handling works

### Functionality
✅ Schedule management (add/edit/delete)
✅ Manual dispense completes cycle
✅ Scheduled dispense triggers on time
✅ Sensors detect correctly
✅ Servo dispenses reliably
✅ Battery monitoring accurate

### Reliability
✅ Runs 24+ hours without issues
✅ Schedules persist after restart
✅ No memory leaks
✅ Auto-reconnect works
✅ Schedule accuracy ±5 seconds

---

## 📊 Estimated Time Investment

| Phase | Duration | Complexity |
|-------|----------|------------|
| 1. Preparation | 30 min | Easy |
| 2. Hardware Assembly | 1-2 hours | Medium |
| 3. Firmware Flashing | 30 min | Easy |
| 4. Hardware Testing | 30 min | Easy |
| 5. Network Testing | 30 min | Medium |
| 6. API Testing | 1 hour | Medium |
| 7. Integration Testing | 1-2 hours | Medium |
| 8. Compatibility Testing | 2 hours | Hard |
| 9. Extended Testing | 24+ hours | Easy (passive) |
| 10. Production Prep | Varies | Hard |
| **Total Active Time** | **7-10 hours** | |
| **Total Calendar Time** | **2-3 days** | |

---

## 🛠️ Tools & Resources Quick Reference

### Software Tools
- **VS Code:** Code editor
- **PlatformIO:** ESP32 development environment
- **Serial Monitor:** Debug output (built into PlatformIO)
- **Node.js & npm:** React Native development
- **React Native CLI:** Mobile app building

### Hardware Tools
- Multimeter (voltage/continuity testing)
- Screwdriver (sensor adjustment)
- Wire strippers
- Breadboard
- Jumper wires

### Documentation
- [WIRING_DIAGRAM.md](WIRING_DIAGRAM.md) - Hardware connections
- [ESP32_SETUP_GUIDE.md](ESP32_SETUP_GUIDE.md) - Complete setup process
- [COMPATIBILITY_TEST_CHECKLIST.md](COMPATIBILITY_TEST_CHECKLIST.md) - Testing framework
- [TROUBLESHOOTING_QUICK_GUIDE.md](TROUBLESHOOTING_QUICK_GUIDE.md) - Problem solving
- [esp32-firmware/API_REFERENCE.md](esp32-firmware/API_REFERENCE.md) - API documentation
- [esp32-firmware/CONNECTION_GUIDE.md](esp32-firmware/CONNECTION_GUIDE.md) - Connection details

---

## 🚨 Common Pitfalls to Avoid

### Hardware
❌ Connecting 5V to 3.3V pins (can damage ESP32)
❌ Reversing LED polarity (won't light up)
❌ Using active buzzer instead of passive
❌ Insufficient power for servo (use external supply)
❌ Wrong resistor values in voltage divider

### Firmware
❌ Forgetting to set baud rate to 115200 in Serial Monitor
❌ Not holding BOOT button when upload fails
❌ Mismatched config between firmware and app
❌ Wrong GPIO pin numbers

### App Connection
❌ Phone not connected to SmartMed_Device WiFi
❌ Mobile data enabled (causes routing issues)
❌ VPN blocking local network
❌ Wrong IP address in app config
❌ Missing Bluetooth permissions on Android

### Testing
❌ Testing on unstable USB power
❌ Not checking Serial Monitor for errors
❌ Skipping individual component tests
❌ Not verifying schedule persistence

---

## 📞 Getting Help

### Debugging Checklist

**Before asking for help, check:**

1. **Serial Monitor Output**
   - Does it show "Ready" message?
   - Any error messages?
   - What was the last action before error?

2. **Hardware Connections**
   - All wires secure?
   - Correct GPIO pins?
   - Proper polarity?
   - Sufficient power?

3. **Configuration Match**
   - WiFi SSID/password same in firmware and app?
   - BLE UUIDs match?
   - API endpoints correct?

4. **Troubleshooting Tried**
   - Checked [TROUBLESHOOTING_QUICK_GUIDE.md](TROUBLESHOOTING_QUICK_GUIDE.md)?
   - Tried emergency reset procedure?
   - Tested components individually?

### Information to Gather

When reporting an issue, include:

1. **Environment:**
   - ESP32 board model
   - Power source (USB/battery)
   - Phone model & OS version
   - App version

2. **Symptoms:**
   - What's not working?
   - When did it start?
   - Any error messages?

3. **Serial Monitor Log:**
   - Last 50 lines of output
   - Include boot sequence

4. **Steps Taken:**
   - What have you tried?
   - What worked/didn't work?

---

## ✅ Pre-Flight Checklist

**Before declaring "Done", verify:**

### Configuration
- [ ] WiFi SSID = "SmartMed_Device"
- [ ] WiFi Password = "smartmed123"
- [ ] BLE Name = "SmartMed"
- [ ] All UUIDs match between firmware and app
- [ ] IP address = 192.168.4.1

### Hardware
- [ ] All components tested individually
- [ ] Servo moves smoothly (no jamming)
- [ ] Buzzer audible from 2 meters
- [ ] IR sensors detect reliably
- [ ] LED visible
- [ ] Battery monitoring accurate (if installed)

### Connectivity
- [ ] WiFi Direct connects in < 10 seconds
- [ ] BLE connects in < 15 seconds
- [ ] API responses < 200ms
- [ ] Auto-reconnect works

### Functionality
- [ ] Can add schedule via app
- [ ] Can delete schedule via app
- [ ] Manual dispense completes full cycle
- [ ] Scheduled dispense triggers on time
- [ ] Schedules persist after restart
- [ ] Battery status updates

### Reliability
- [ ] Ran for 24+ hours without crash
- [ ] All scheduled dispenses triggered
- [ ] No memory leaks observed
- [ ] Connection remained stable

### Safety
- [ ] No overheating components
- [ ] No exposed wiring
- [ ] Battery charging safely (if applicable)
- [ ] Servo can't injure user
- [ ] All connections secure

---

## 🎓 Learning Outcomes

By completing this setup, you will have learned:

✅ ESP32 hardware interfacing (GPIO, PWM, ADC)
✅ WiFi Access Point configuration
✅ Bluetooth Low Energy (BLE) communication
✅ HTTP REST API design and implementation
✅ Servo motor control
✅ Sensor integration (IR sensors)
✅ Power management and battery monitoring
✅ React Native mobile app development
✅ Cross-platform debugging techniques
✅ Integration testing methodologies

---

## 🚀 Next Steps After Completion

### Immediate Next Steps:
1. **User Testing:** Have someone else try the device
2. **Refinement:** Adjust based on feedback
3. **Documentation:** Create user manual
4. **Backup:** Save final working code

### Future Enhancements:
- Add display screen (OLED/LCD)
- Implement cloud sync
- Add medication database
- Create refill reminder
- Multi-compartment support
- Voice assistant integration
- SMS/email notifications
- Caregiver dashboard

### Deployment:
- Design custom enclosure
- Finalize mechanical design
- Create installation guide
- Prepare maintenance procedures
- Plan for updates/support

---

## 📝 Documentation Maintenance

**Keep these documents updated:**

- Add new issues to TROUBLESHOOTING_QUICK_GUIDE.md
- Update wiring if hardware changes
- Document any config changes
- Record calibration values
- Note any modifications

---

## 🎉 Congratulations!

Once you complete all phases and pass the compatibility tests, you'll have a **fully functional SmartMed medication dispenser** with:

✅ Automated pill dispensing
✅ Customizable schedules  
✅ Mobile app control (WiFi & BLE)
✅ Real-time monitoring
✅ Reliable operation
✅ Professional-grade integration

**Welcome to the world of IoT healthcare devices! 🏥💊**

---

**Start Your Journey:** → [WIRING_DIAGRAM.md](WIRING_DIAGRAM.md)
