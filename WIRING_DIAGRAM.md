# SmartMed ESP32 Wiring Diagram

## 📐 Complete Wiring Schematic

```
                              SmartMed Pill Dispenser
                              ESP32 Development Board
                              
                    ╔═══════════════════════════════════╗
                    ║         ESP32-DevKitC             ║
                    ║                                   ║
       Servo ───────║ GPIO 18 (PWM)            5V  ║───────┐
       Signal       ║                                   ║        │
                    ║ GPIO 19                      GND ║───────┼──────┐
       Buzzer +     ║                                   ║        │      │
                    ║ GPIO 21                      3V3 ║        │      │
       IR Hand      ║                                   ║        │      │
       Sensor OUT   ║ GPIO 22                      EN  ║        │      │
       Pill         ║                                   ║        │      │
       Sensor OUT   ║ GPIO 2                       VP  ║        │      │
       LED +        ║                                   ║        │      │
                    ║ GPIO 34 (ADC)                VN  ║        │      │
       Battery      ║                                   ║        │      │
       Monitor      ║                                   ║        │      │
                    ╚═══════════════════════════════════╝        │      │
                                                                 │      │
                            5V Power Rail ◄──────────────────────┘      │
                                                                        │
                            GND (Ground) ◄──────────────────────────────┘

```

---

## 🔌 Component Connection Details

### 1. Servo Motor (SG90 or similar)

**Component:** Rotating mechanism for pill dispensing

```
┌─────────────┐
│   Servo     │
│   Motor     │
└─────┬───────┘
      │
      ├── Red/Brown Wire (VCC)    → ESP32 5V
      ├── Brown/Black Wire (GND)  → ESP32 GND
      └── Orange/Yellow (Signal)  → ESP32 GPIO 18
```

**Notes:**
- Servo draws 100-500mA under load
- May need external 5V power supply if using USB
- Position range: 0° (home) to 180° (max rotation)
- Dispense angle: 60° for 6-slot rotating disk

**Power Requirement:** 5V, up to 500mA

---

### 2. Buzzer (Passive Type)

**Component:** Alarm/notification sound

```
┌─────────────┐
│   Buzzer    │
│  (Passive)  │
└─────┬───────┘
      │
      ├── Positive (+)  → ESP32 GPIO 19
      └── Negative (-)  → ESP32 GND
```

**Notes:**
- **Must use PASSIVE buzzer** (has internal oscillator)
- Active buzzers won't work with this code
- Can be replaced with small speaker + 100Ω resistor
- Volume adjustable in firmware (PWM duty cycle)

**Power Requirement:** 5V, ~30mA

---

### 3. IR Hand Detection Sensor

**Component:** Detects hand/person in front of dispenser

```
┌──────────────────┐
│  IR Obstacle     │
│  Sensor Module   │
└────────┬─────────┘
         │
         ├── VCC → ESP32 5V
         ├── GND → ESP32 GND
         └── OUT → ESP32 GPIO 21
```

**Module Pinout:**
```
  ┌─────────────┐
  │  Pot  LED   │  ← Potentiometer for sensitivity
  │  [o]  [●]   │  ← LED indicator (lights when detected)
  │             │
  │ VCC GND OUT │
  └──┬───┬───┬──┘
     │   │   │
     │   │   └─── Digital output (HIGH when object detected)
     │   └─────── Ground
     └─────────── 5V power
```

**Setup:**
1. Adjust potentiometer for 5-10cm detection range
2. Turn clockwise = more sensitive (longer range)
3. Turn counter-clockwise = less sensitive (shorter range)
4. Test: LED should light when hand nearby

**Power Requirement:** 5V, ~20mA

---

### 4. Pill Detection Sensor

**Component:** Confirms pill has dropped from dispenser

```
┌──────────────────┐
│  IR Reflective   │
│  Sensor Module   │
└────────┬─────────┘
         │
         ├── VCC → ESP32 5V
         ├── GND → ESP32 GND
         └── OUT → ESP32 GPIO 22
```

**Mounting Position:**
```
        [Pill Compartment]
              │
              ▼
        ┌─────────┐
        │  Pill   │ ← Pill drops here
        └────┬────┘
             ▼
        [IR Sensor] ← Detects pill passing through
             │
        [Collection Cup]
```

**Setup:**
- Position sensor in pill drop path
- Adjust sensitivity so it triggers when pill passes
- Can use break-beam sensor or reflective sensor

**Power Requirement:** 5V, ~20mA

---

### 5. Status LED

**Component:** Visual indicator for device status

```
                    220Ω
ESP32 GPIO 2 ───┬──[===]──── LED Anode (+)
                │
                │           LED Cathode (-)
                └────────────────┬─────────── ESP32 GND
```

**LED Details:**
- Any color (Red, Green, Blue)
- Standard 5mm LED
- 220Ω resistor required (prevents burning LED)
- Blinks pattern indicates status:
  - 3 fast blinks = Boot successful
  - Steady on = Connected
  - Slow blink = Idle
  - Fast blink = Dispensing

**Polarity Important:**
- Long leg (+) → resistor → GPIO 2
- Short leg (-) → GND

**Power Requirement:** 3.3V, ~20mA

---

### 6. Battery Voltage Monitor (Optional)

**Component:** Monitors battery level for low-power warning

```
Battery (+) 3.7-4.2V
      │
      │
    ┌─┴─┐
    │   │  10kΩ resistor
    │   │
    └─┬─┘
      ├────────── ESP32 GPIO 34 (ADC input)
      │
    ┌─┴─┐
    │   │  10kΩ resistor
    │   │
    └─┬─┘
      │
     GND

Voltage divider: Vout = Vin × (R2 / (R1 + R2))
                       = 4.2V × (10kΩ / 20kΩ)
                       = 2.1V (safe for ESP32 ADC)
```

**Important:**
- ESP32 ADC max input = 3.3V
- Battery max voltage = 4.2V
- Voltage divider reduces to safe level
- **Both resistors must be 10kΩ** (equal values)

**Battery Voltage Reference:**
- 4.2V = 100% (fully charged)
- 3.7V = 50% (nominal)
- 3.4V = 20% (low)
- 3.0V = 0% (empty)

**Power Requirement:** No power draw (passive circuit)

---

## 🔋 Power Supply Options

### Option A: USB Power (Development/Testing)

```
Computer USB Port
      │
      ▼
   [USB Cable]
      │
      ▼
ESP32 Micro USB Port
      │
      ├─── 5V rail (powers servo, sensors)
      └─── ESP32 chip gets 3.3V via onboard regulator
```

**Pros:**
- Easy for development
- No battery needed
- Serial Monitor access

**Cons:**
- Not portable
- USB port may not provide enough current for servo
- Computer must be on

---

### Option B: Battery Power (Production)

```
18650 Li-ion Battery (3.7V nominal, 4.2V max)
      │
      ▼
┌─────────────────┐
│  TP4056 Charge  │  ← USB charging module
│     Module      │
└────────┬────────┘
         │
         ├── BAT+ ────┐
         │            │
         ├── BAT- ────┼─── 10kΩ ──── GPIO 34
         │            │              (voltage monitor)
         │            └─── 10kΩ ──── GND
         │
    [Power Switch]
         │
         ├── OUT+ ─── ESP32 VIN (5V)
         └── OUT- ─── ESP32 GND
```

**Components:**
- **18650 Li-ion cell:** 3.7V, 2000-3500mAh
- **TP4056 module:** Charging circuit with protection
- **Power switch:** On/off control

**Battery Life Estimate:**
- Capacity: 2500mAh
- Idle consumption: 80mA (WiFi on)
- Active consumption: 300mA (during dispense)
- Dispenses: 4x per day, 15 seconds each
- **Estimated life: 2-4 weeks** between charges

**Charging:**
- Connect micro USB to TP4056 module
- Red LED = charging
- Blue/Green LED = fully charged
- Charge time: 2-4 hours

---

### Option C: External Power Adapter

```
Wall Adapter (5V 2A)
      │
      ▼
  [DC Jack]
      │
      ├─── (+) ─── ESP32 VIN
      └─── (-) ─── ESP32 GND
```

**Specifications:**
- Output: 5V DC
- Current: 2A minimum (2000mA)
- Connector: 2.1mm barrel jack or screw terminals

**Best for:**
- Stationary installation
- Always-on operation
- Highest reliability

---

## 📏 Breadboard Layout

### Compact Layout (Half Breadboard)

```
        Power Rails              Main Area
        ═══════════              ═════════════════════════════
Row 1:  + + + + + + +              (ESP32 positioned here)
Row 2:  - - - - - - -              
                                   [ESP32 DevKitC Module]
Row 3:                             Pins inserted into breadboard
Row 4:                             
                                   GPIO Connections
Row 5:  [Servo]                    GPIO 18 ──┐
Row 6:   Red → +                             │
Row 7:   Brown → -                           ├─ Servo Signal
Row 8:   Signal ──────────────────────────────┘
Row 9:  
Row 10: [Buzzer]                   GPIO 19 ──┐
Row 11:  (+) ─────────────────────────────────┤
Row 12:  (-) → -                              │
                                              │
Row 15: [IR Hand]                  GPIO 21 ──┼─ IR OUT
Row 16:  VCC → +                              │
Row 17:  GND → -                              │
Row 18:  OUT ─────────────────────────────────┤
                                              │
Row 20: [Pill Sensor]              GPIO 22 ──┼─ Pill OUT
Row 21:  VCC → +                              │
Row 22:  GND → -                              │
Row 23:  OUT ─────────────────────────────────┘
Row 24: 
Row 25: [LED]                      GPIO 2 ───┬── 220Ω ──┬── LED (+)
Row 26:                                      │          │
Row 27:                            GND ──────┴──────────┴── LED (-)
Row 28:
Row 29: [Battery Monitor]          GPIO 34 ──┬── 10kΩ ──┬── VBAT
Row 30:                            GND ───────┴── 10kΩ ──┘

Power Rails:
  + rail → Connected to ESP32 5V
  - rail → Connected to ESP32 GND
```

**Color Code Suggestion:**
- Red wires = Power (5V)
- Black wires = Ground
- Yellow/Orange = Signal/Data
- Blue = Sensors
- Green = LED

---

## 🛠️ Tools & Materials Needed

### Tools Required
- [ ] Soldering iron (optional, for headers)
- [ ] Wire strippers
- [ ] Small screwdriver (for potentiometers)
- [ ] Multimeter (for testing voltage)
- [ ] USB cable (micro USB)

### Materials Required
- [ ] ESP32 DevKitC board
- [ ] Half-size breadboard (or full size)
- [ ] Jumper wires (M-M, M-F)
- [ ] All components listed above
- [ ] 220Ω resistor (1x for LED)
- [ ] 10kΩ resistors (2x for battery monitor)

### Optional
- [ ] Female headers (for removable connections)
- [ ] Heat shrink tubing
- [ ] Wire labels
- [ ] Project enclosure
- [ ] Mounting hardware

---

## ⚠️ Safety Notes

### Electrical Safety
- ✅ Double-check polarity before powering on
- ✅ Never exceed 3.3V on GPIO pins
- ✅ Use voltage divider for battery monitoring
- ✅ Don't short VCC to GND
- ✅ Disconnect power when wiring

### Battery Safety (if using Li-ion)
- ✅ Use protected 18650 cells
- ✅ Never discharge below 3.0V
- ✅ Never charge above 4.2V
- ✅ Use proper charging module (TP4056)
- ✅ Don't puncture or overheat battery
- ✅ Store in cool, dry place

### Servo Safety
- ✅ Don't force servo beyond limits
- ✅ Ensure mechanical parts move freely
- ✅ Provide adequate power (500mA)
- ✅ Disconnect if overheating

---

## ✅ Pre-Power Checklist

**Before connecting power, verify:**

- [ ] No short circuits (VCC to GND)
- [ ] All components correctly oriented
- [ ] Resistors in correct positions
- [ ] Servo wires correct (Red=5V, Brown=GND, Orange=Signal)
- [ ] LED polarity correct (long leg to resistor to GPIO)
- [ ] Sensor modules powered from 5V (not 3.3V)
- [ ] No loose wires
- [ ] Breadboard connections secure

**After power on:**

- [ ] Status LED lights up
- [ ] ESP32 LED blinks (if board has one)
- [ ] No components getting hot
- [ ] No burning smell
- [ ] Sensor LEDs indicate power
- [ ] Serial Monitor shows boot message

---

## 📸 Visual Reference

### Pin Identification on ESP32 DevKitC

```
      USB Port
         │
    ┌────┴────┐
    │         │
EN  │●       ●│ 3V3       ← 3.3V Output (max 500mA)
VP  │●       ●│ GND       ← Ground
VN  │●       ●│ GPIO 15
GPIO 34 ●   ● │ GPIO 2    ← Status LED
GPIO 35 ●   ● │ GPIO 0
GPIO 32 ●   ● │ GPIO 4
GPIO 33 ●   ● │ GPIO 16
GPIO 25 ●   ● │ GPIO 17
GPIO 26 ●   ● │ GPIO 5
GPIO 27 ●   ● │ GPIO 18   ← Servo Signal
GPIO 14 ●   ● │ GPIO 19   ← Buzzer
GPIO 12 ●   ● │ GPIO 21   ← IR Hand Sensor
    ─────────
GPIO 13 ●   ● │ GPIO 3
GND ●        ●│ GPIO 1
VIN ●        ●│ GPIO 22   ← Pill Sensor
    │         │ GPIO 23
    │         │
    └─────────┘

VIN = 5V Input (when powered externally)
GND = Ground (multiple pins available)
```

**Note:** Your ESP32 board may have slight differences. Check your board's pinout diagram.

---

## 🔧 Testing Each Connection

### Test Procedure:

**1. Power Test**
```
□ Connect only power (5V & GND)
□ Check Serial Monitor
□ Should see boot message
```

**2. LED Test**
```
□ Connect LED circuit
□ Power on
□ Should blink 3 times on boot
```

**3. Servo Test**
```
□ Connect servo
□ Power on
□ In Serial: TEST_SERVO
□ Should move and return
```

**4. Buzzer Test**
```
□ Connect buzzer
□ In Serial: TEST_BUZZER
□ Should beep 3 times
```

**5. Sensor Test**
```
□ Connect IR sensor
□ Wave hand in front
□ Serial should show "Hand detected"
```

**6. Complete System Test**
```
□ All components connected
□ Power on
□ Run health check
□ All systems operational
```

---

**Ready to build? Follow the [ESP32_SETUP_GUIDE.md](ESP32_SETUP_GUIDE.md) next!**
