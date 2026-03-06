# 🔌 SmartMed ESP32 Simplified Wiring Diagram

## ⚠️ SIMPLIFIED HARDWARE SETUP

**This project now uses BASIC components only:**
- ✅ ESP32 DevKit Board
- ✅ Servo Motor (SG90)  
- ✅ Buzzer (Passive 5V)
- ✅ Jumper Wires
- ✅ Breadboard
- ✅ Battery Setup (Optional - 18650 Li-ion)

**❌ NO SENSORS NEEDED:**
- ❌ No IR hand detection sensor
- ❌ No pill detection sensor  
- ❌ No external LED (uses built-in ESP32 LED)

**How it works:** Time-based alarms + manual app confirmation instead of automatic sensor detection.

---

## 📐 Visual Wiring Diagram

```
                              SmartMed Pill Dispenser
                              SIMPLIFIED VERSION
                              
                    ╔═══════════════════════════════════╗
                    ║         ESP32-DevKitC             ║
                    ║                                   ║
                    ║ GPIO 18 ───────────► Servo Signal ║
                    ║                     (Orange Wire) ║
                    ║ GPIO 19 ───────────► Buzzer (+)   ║
                    ║                                   ║
                    ║ GPIO 2  ───────────► Built-in LED ║
                    ║                     (No wire)     ║
                    ║ GPIO 34 ───────────► Battery      ║
                    ║         (ADC)       Monitor       ║
                    ║                     (Optional)    ║
                    ║                                   ║
                    ║ 5V   ◄──────────────► Servo VCC   ║
                    ║                      (Red Wire)   ║
                    ║ GND  ◄──────────────► All GNDs    ║
                    ║                      (Black)      ║
                    ╚═══════════════════════════════════╝
```

---

## 🔩 Pin-by-Pin Connections

### ⚙️ 1. Servo Motor (SG90 or compatible)

**Purpose:** Rotates pill dispenser to drop medication

```
┌─────────────────┐
│  Servo Motor    │       ESP32 Connection
│    (SG90)       │
├─────────────────┤
│ Red Wire   (5V) │  ────► ESP32 5V pin
│ Brown Wire (GND)│  ────► ESP32 GND pin  
│ Orange    (SIG) │  ────► ESP32 GPIO 18
└─────────────────┘
```

**Specifications:**
- Voltage: 4.8V - 6V (use ESP32's 5V)
- Current: 100-500mA (depending on load)
- Rotation: 0° to 180°
- Dispense angle: 60° per slot (for 6-compartment disk)

**⚠️ Important:**
- Servo needs stable 5V power
- If servo jitters, use external 5V power supply
- USB power usually sufficient for testing

---

### 🔊 2. Passive Buzzer

**Purpose:** Audio alarm for medication reminders

```
┌─────────────────┐
│  Passive Buzzer │       ESP32 Connection
│     (5V)        │
├─────────────────┤
│ (+) Positive    │  ────► ESP32 GPIO 19
│ (-) Negative    │  ────► ESP32 GND
└─────────────────┘
```

**Specifications:**
- Type: **PASSIVE** buzzer (requires PWM signal)
- Voltage: 3-5V
- Current: ~30mA
- Frequency: Controlled by firmware

**⚠️ Important:**
- **MUST be passive buzzer** (not active)
- Passive buzzers have 2 pins only
- Active buzzers won't work with this code
- If buzzer is quiet, check polarity

---

### 💡 3. Status LED (Built-in)

**Purpose:** Visual indicator for device status

```
┌─────────────────┐
│  ESP32 Board    │
│  Built-in LED   │  ────► GPIO 2 (Internal)
│   (No wiring)   │
└─────────────────┘
```

**How it works:**
- Most ESP32 boards have built-in LED on GPIO 2
- LED turns ON during: Alarm ringing, Dispensing
- LED turns OFF when: Idle, After successful dispense

**If your ESP32 has no built-in LED:**
```
ESP32 GPIO 2 ──► LED Anode (+)
                     │
                     └──► 220Ω Resistor ──► GND
```

---

### 🔋 4. Battery Monitoring (Optional)

**Purpose:** Track battery level for portable operation

```
                    Voltage Divider Circuit
                    
Battery (+) ──┬──► 10kΩ Resistor ──┬──► ESP32 GPIO 34 (ADC)
  (3.0-4.2V)  │                     │
              │                     └──► 10kΩ Resistor ──► GND
              │
              └──────────────────────────► TP4056 IN+
              
GND ──────────────────────────────────► TP4056 IN-

TP4056 OUT+ ────────────────────────► ESP32 VIN (or 5V)
TP4056 OUT- ────────────────────────► ESP32 GND
```

**Why voltage divider?**
- 18650 battery voltage: 3.0V (empty) to 4.2V (full)
- ESP32 ADC max input: 3.3V
- Voltage divider reduces voltage by half: 1.5V to 2.1V (safe range)

**Components needed:**
- 18650 Li-ion battery (3.7V nominal, 2000-3400mAh)
- TP4056 charging module (micro USB charging)
- 2x 10kΩ resistors (1/4W)

**Battery monitoring formula:**
```
Actual Voltage = ADC Reading × 2
Battery % = (Voltage - 3.0) / (4.2 - 3.0) × 100%
```

---

## 🍞 Breadboard Layout

### Minimal Setup (Testing)

```
        Breadboard Top View
        
     Power Rails        Components
  +  ─────────────   ┌──────────────┐
  5V ══════════════   │              │
     ─────────────   │   ESP32      │
  -  ─────────────   │   DevKit     │
 GND ══════════════   │              │
     ─────────────   └──────────────┘
     
     Row 1-5          Servo Motor (SG90)
     ├───[Red]────────► 5V Rail
     ├───[Brown]──────► GND Rail
     └───[Orange]─────► GPIO 18
     
     Row 10-12        Buzzer
     ├───[+]──────────► GPIO 19
     └───[-]──────────► GND Rail
```

**Breadboard Tips:**
1. Use power rails for 5V and GND distribution
2. Keep wires short to reduce noise
3. Place ESP32 across center gap
4. Servo and buzzer on separate rows
5. Color code wires: Red=5V, Black=GND, Yellow=Signal

---

## ⚡ Power Supply Options

### Option A: USB Power (Development/Testing)

```
Computer USB ──► Micro USB Cable ──► ESP32

✅ Pros: Simple, stable, no battery needed
❌ Cons: Not portable, limited to desk use
```

**Best for:** Firmware development, testing, troubleshooting

---

### Option B: Battery Power (Portable/Production)

```
18650 Battery ──► TP4056 Module ──► ESP32 VIN
                      ↑
                  Micro USB (Charging)

✅ Pros: Portable, can run 8-24 hours
❌ Cons: Needs charging, voltage monitoring
```

**Battery Runtime Estimate:**
- Battery capacity: 2500mAh (typical)
- ESP32 consumption: ~80mA (WiFi active) + 40mA (BLE) = 120mA average
- Servo: 100mA × 2 seconds per dispense
- Runtime: ~18-20 hours continuous

**Best for:** Bedside use, portable medication reminder

---

### Option C: Hybrid (Battery + Wall Adapter)

```
Wall Adapter (5V 2A) ──► TP4056 IN ──► ESP32
                              │
                         18650 Battery (Backup)

✅ Pros: Always charged, automatic backup
❌ Cons: More complex wiring
```

**Best for:** Production/permanent installation

---

## 🔍 Pre-Power Safety Checklist

**Before connecting power, verify:**

- [ ] **All GND pins connected to common ground**
- [ ] **5V not shorted to GND** (use multimeter continuity test)
- [ ] **Servo wires correct:** Red=5V, Brown=GND, Orange=Signal
- [ ] **Buzzer polarity correct** (+ to GPIO 19, - to GND)
- [ ] **No loose wires** touching conductive surfaces
- [ ] **ESP32 seated properly** in breadboard (if using headers)
- [ ] **Battery polarity correct** (+ to +, - to -)
- [ ] **Voltage divider connected to GPIO 34** (if using battery monitoring)

**⚠️ Common Mistakes:**
- ❌ Connecting battery directly to GPIO 34 (will damage ESP32!)
- ❌ Using active buzzer instead of passive
- ❌ Reversing servo signal and power wires
- ❌ Forgetting common ground between components

---

## 🧪 Quick Test Sequence

After wiring, test each component:

### 1️⃣ Power Test
```
Connect ESP32 to USB
Expected: Power LED on ESP32 lights up
```

### 2️⃣ Firmware Upload
```
Upload SmartMed firmware via PlatformIO
Expected: "Upload Success" message
```

### 3️⃣ Serial Monitor
```
Open Serial Monitor (115200 baud)
Expected: Device info and "SmartMed Ready!" message
```

### 4️⃣ Servo Test
```
Type in Serial: TEST_SERVO
Expected: Servo rotates through all positions
```

### 5️⃣ Buzzer Test
```
Type in Serial: TEST_BUZZER
Expected: Buzzer beeps 3 times
```

### 6️⃣ Battery Test (if installed)
```
Type in Serial: TEST_BATTERY
Expected: Battery voltage and percentage displayed
```

---

## 📊 Component Summary Table

| Component | Pin | Type | Voltage | Current | Notes |
|-----------|-----|------|---------|---------|-------|
| Servo Motor | GPIO 18 | PWM Output | 5V | 100-500mA | SG90 or compatible |
| Buzzer | GPIO 19 | Digital Output | 3-5V | ~30mA | Must be passive type |
| Status LED | GPIO 2 | Digital Output | 3.3V | ~20mA | Built-in (usually) |
| Battery Monitor | GPIO 34 | ADC Input | 0-3.3V | N/A | Via voltage divider |
| Power | 5V | Input | 5V | 1-2A | USB or battery |
| Ground | GND | Common | 0V | N/A | Shared by all |

---

## 🆘 Troubleshooting Quick Guide

### Problem: Servo doesn't move
**Solutions:**
1. Check 5V power connection (red wire)
2. Verify GPIO 18 connection (orange wire)
3. Try external 5V power supply (USB might not provide enough current)
4. Test servo separately with simple code

### Problem: Buzzer silent
**Solutions:**
1. Confirm it's **passive** buzzer (not active)
2. Check polarity (+ to GPIO 19)
3. Try different buzzer (some are very quiet)
4. Verify GPIO 19 connection with LED test

### Problem: No battery reading
**Solutions:**
1. Check voltage divider resistors (both 10kΩ?)
2. Verify GPIO 34 connection (ADC pin)
3. Ensure battery connected to TP4056
4. Test without voltage divider using multimeter

### Problem: LED doesn't light
**Solutions:**
1. Most ESP32 boards have built-in LED on GPIO 2
2. If no built-in LED, add external LED + 220Ω resistor
3. Check LED polarity (long leg = +)
4. Verify resistor value (220Ω, not 220kΩ)

---

## 📸 Reference Images

### Servo Motor Pinout
```
    View from bottom
    ┌─────────────┐
    │             │
    │    Motor    │
    │             │
    └─┬───┬───┬───┘
      │   │   │
     Red  Org Brn
     5V  Sig GND
```

### ESP32 DevKitC Pinout (Relevant Pins)
```
      ┌─────────┐
      │ USB     │
      ├─────────┤
  5V  │ VIN  GND│ GND
      │ 3V3   34│ GPIO 34 (ADC)
      │ EN    35│
      │         │
      │ 18   2 │ GPIO 2 (LED)
      │ 19     │ GPIO 19 (Buzzer)
      │ 18     │ GPIO 18 (Servo)
      └─────────┘
```

---

## ✅ Final Checklist

**Before first power-on:**

- [ ] All connections match this diagram
- [ ] No short circuits (test with multimeter)
- [ ] Servo wired correctly (3 wires in right order)
- [ ] Buzzer polarity correct
- [ ] Battery polarity correct (if using battery)
- [ ] Voltage divider calculated correctly (2x 10kΩ)
- [ ] All grounds connected together
- [ ] Firmware uploaded successfully

**After power-on:**

- [ ] ESP32 power LED lights up
- [ ] Serial Monitor shows boot message
- [ ] Servo test passes
- [ ] Buzzer test passes
- [ ] Battery reading correct (if applicable)
- [ ] WiFi AP broadcasts "SmartMed_Device"

---

## 📚 Next Steps

1. ✅ Complete wiring per this diagram
2. ✅ Upload firmware from `esp32-firmware/` folder
3. ✅ Run all hardware tests (see [ESP32_SETUP_GUIDE.md](ESP32_SETUP_GUIDE.md))
4. ✅ Connect mobile app (see [COMPATIBILITY_TEST_CHECKLIST.md](COMPATIBILITY_TEST_CHECKLIST.md))
5. ✅ Test medication schedule
6. ✅ Verify alarm and dispensing

**Need help?** See [TROUBLESHOOTING_QUICK_GUIDE.md](TROUBLESHOOTING_QUICK_GUIDE.md)

---

**Document Version:** Simplified v2.0 (No Sensors)  
**Last Updated:** January 2026  
**Compatible with:** SmartMed Firmware v1.0+
