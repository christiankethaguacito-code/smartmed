# Servo Motor Wiring Diagram

## SG90 Servo to ESP32 Connection

```
┌─────────────────────────────────────────────────────┐
│                    ESP32 DevKit                      │
│                                                      │
│  ┌────────────────────────────────────────────┐    │
│  │                                             │    │
│  │              ┌─────────┐                    │    │
│  │              │  USB-C  │                    │    │
│  │              └────┬────┘                    │    │
│  │                   │                         │    │
│  ├───────────────────┼─────────────────────────┤    │
│  │ 3.3V              │                  5V  ●──┼────┼──► RED wire (Power)
│  │ EN                │                 GND  ●──┼────┼──► BROWN wire (Ground)
│  │ VP/36             │                  23   │    │
│  │ VN/39             │                  22   │    │
│  │ 34                │                  TX0  │    │
│  │ 35                │                  RX0  │    │
│  │ 32                │                  21   │    │
│  │ 33                │                  19   │    │
│  │ 25                │                  18 ●─┼────┼──► ORANGE wire (Signal/Control)
│  │ 26                │                  5    │    │
│  │ 27                │                  17   │    │
│  │ 14                │                  16   │    │
│  │ 12                │                  4    │    │
│  │ GND               │                  0    │    │
│  │ 13                │                  2    │    │
│  │ D2                │                  15   │    │
│  │ D3                │                  D1   │    │
│  │ CMD               │                  CLK  │    │
│  └───────────────────┴─────────────────────────┘    │
│                                                      │
└─────────────────────────────────────────────────────┘
                        │
                        │
                        ▼
              ┌─────────────────┐
              │   SG90 Servo    │
              │                 │
              │  ┌───┬───┬───┐  │
              │  │ │ │ │ │ │ │  │
              │  └─┼─┴─┼─┴─┼─┘  │
              │    │   │   │    │
              │    │   │   └────┼─── ORANGE/YELLOW (Signal) → GPIO 18
              │    │   └────────┼─── RED/+ (Power 4.8-6V)  → 5V
              │    └────────────┼─── BROWN/BLACK (Ground)   → GND
              │                 │
              └─────────────────┘
```

## Wire Color Reference

**Standard SG90 Servo Colors:**
- 🟠 **ORANGE** (or Yellow/White) = **Signal/PWM** → GPIO 18
- 🔴 **RED** (or Orange-Red) = **Power/VCC** → 5V
- 🟤 **BROWN** (or Black) = **Ground/GND** → GND

## Step-by-Step Wiring

### Option 1: Using ESP32 Power (May not work - insufficient current)
```
1. Servo RED wire    → ESP32 5V pin
2. Servo BROWN wire  → ESP32 GND pin
3. Servo ORANGE wire → ESP32 GPIO 18 pin
```

### Option 2: Using External Power (RECOMMENDED)
```
External 5V Power Supply (Battery Pack/USB Power Bank)
    │
    ├─ (+) → Servo RED wire
    └─ (-) → Servo BROWN wire + ESP32 GND (MUST share common ground!)
    
ESP32 GPIO 18 → Servo ORANGE wire
```

## Visual Breadboard Connection

```
        External 5V Source          ESP32
        ┌──────────┐                ┌──────┐
        │ + │ - │  │                │      │
        └──┬──┬───┘                │      │
           │  │                     │      │
        ┌──┘  └────────────┐        │      │
        │                  │        │      │
        │  ┌───────────────┼────────┼─ GND │ (Common Ground!)
        │  │               │        │      │
        ▼  ▼               │        │      │
    ┌────────────┐         │        │      │
    │  RED       │         │        │      │
    │  BROWN     │         │        │      │
    │  ORANGE    │─────────┼────────┼─ 18  │
    │            │         │        │      │
    │   SERVO    │         │        └──────┘
    └────────────┘         │
```

## Troubleshooting

### Servo doesn't move but code runs:
1. ✅ **Check power**: Servo needs 4.8-6V and 500-1000mA current
2. ✅ **Use external power**: ESP32 5V pin may not provide enough current
3. ✅ **Common ground**: External power GND MUST connect to ESP32 GND
4. ✅ **Test servo**: Try connecting to external 5V directly to check if servo works
5. ✅ **Check wiring**: Verify ORANGE wire is on GPIO 18, not another pin

### Serial Monitor shows test running:
```
Slot 0 -> 0°      ← Code is working!
Slot 1 -> 60°
Slot 2 -> 120°
```
This means the ESP32 is sending signals correctly. Power issue if servo doesn't move.

## Current Wiring Checklist

- [ ] Servo RED wire connected to 5V source
- [ ] Servo BROWN wire connected to GND
- [ ] Servo ORANGE wire connected to GPIO 18
- [ ] If using external power: GND is shared between external supply and ESP32
- [ ] Power supply provides 4.8-6V at 500mA minimum
- [ ] All connections are firm (no loose wires)

## Next Steps After Servo Works

1. ✅ Verify servo rotates through all 6 positions (0°, 60°, 120°, 180°, 240°, 300°)
2. Connect buzzer to GPIO 19
3. Restore full firmware (copy main.cpp.backup to main.cpp)
4. Test complete system
