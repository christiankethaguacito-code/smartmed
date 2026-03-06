# SmartMed: An IoT-Based Automated Medication Dispensing System with Mobile Application

---

## CHAPTER 1: INTRODUCTION

### 1.1 Background of the Study

Medication non-adherence is a significant global health concern that affects millions of patients worldwide, particularly the elderly and those with chronic conditions requiring complex medication regimens. According to the World Health Organization (WHO), approximately 50% of patients with chronic diseases fail to take their medications as prescribed, leading to increased hospitalizations, disease progression, and healthcare costs estimated at $300 billion annually in the United States alone.

The elderly population faces unique challenges in medication management, including cognitive decline, visual impairments, and the complexity of managing multiple medications simultaneously. Traditional pill organizers, while helpful, lack the ability to provide timely reminders and cannot track whether medication has actually been dispensed or taken.

The emergence of Internet of Things (IoT) technology has opened new possibilities for healthcare solutions, enabling the development of smart devices that can automate tasks, provide real-time monitoring, and facilitate communication between patients, caregivers, and healthcare providers. The integration of microcontrollers, wireless connectivity, and mobile applications presents an opportunity to address medication adherence challenges through innovative technological solutions.

This study aims to develop SmartMed, an IoT-based automated medication dispensing system that combines hardware automation with a user-friendly mobile application to improve medication adherence and provide peace of mind for patients and their caregivers.

### 1.2 Statement of the Problem

Despite the availability of various medication reminder systems in the market, several gaps persist in addressing the comprehensive needs of patients requiring medication management assistance:

1. **Lack of Automation**: Most existing solutions rely solely on alarms and reminders without physical dispensing mechanisms, leaving patients responsible for manually selecting the correct medication.

2. **Limited Customization**: Current systems often offer fixed alarm durations and notification patterns that may not suit individual patient preferences or hearing capabilities.

3. **Poor Connectivity**: Many devices operate in isolation without mobile connectivity, preventing caregivers from remotely monitoring medication schedules and adherence.

4. **Complex User Interfaces**: Existing solutions frequently feature complicated setup processes that are difficult for elderly users to navigate independently.

5. **High Cost**: Commercial automated dispensing systems are often prohibitively expensive, limiting accessibility for many patients who could benefit from such technology.

This study seeks to address these problems by developing an affordable, user-friendly, and fully automated medication dispensing system with comprehensive mobile application support.

### 1.3 Objectives of the Study

#### 1.3.1 General Objective

To design and develop an IoT-based automated medication dispensing system (SmartMed) integrated with a mobile application that improves medication adherence through scheduled dispensing, customizable alarms, and real-time monitoring capabilities.

#### 1.3.2 Specific Objectives

1. To design and fabricate a servo-controlled medication dispensing mechanism capable of storing and dispensing medications according to programmed schedules.

2. To develop ESP32-based firmware that manages medication schedules, controls dispensing operations, and provides WiFi connectivity for mobile application communication.

3. To create a cross-platform mobile application that enables users to:
   - Add, edit, and delete medication schedules
   - Customize alarm duration and beep patterns
   - Monitor device status in real-time
   - Test device functionality remotely

4. To implement persistent data storage on the microcontroller to retain schedules and settings even during power interruptions.

5. To evaluate the system's functionality, reliability, and user acceptance through testing and validation procedures.

### 1.4 Scope and Limitations

#### 1.4.1 Scope

The SmartMed system encompasses the following:

**Hardware Components:**
- ESP32 microcontroller as the main processing unit
- Servo motor for rotating the medication disk
- 5-slot medication compartment design
- Piezoelectric buzzer for audio alerts
- LED indicator for visual feedback
- Physical button for medication acknowledgment

**Software Components:**
- ESP32 firmware written in C++ using Arduino framework
- RESTful HTTP API for device-application communication
- React Native mobile application for Android devices
- Persistent storage using ESP32's Non-Volatile Storage (NVS)

**Functional Features:**
- Multiple medication schedule management (up to 10 schedules)
- Configurable alarm duration (10-60 seconds)
- Four selectable alarm patterns (Standard, Gentle, Urgent, Melody)
- Automatic slot rotation with home position reset
- Real-time device status monitoring
- WiFi Access Point mode for direct device connection

#### 1.4.2 Limitations

1. The system supports a maximum of 5 medication slots per dispensing cycle, requiring manual refilling after all slots are dispensed.

2. The mobile application is currently optimized for Android devices only.

3. The system operates in WiFi Access Point mode, requiring the user's mobile device to disconnect from their primary network during use.

4. The device does not include medication identification or verification features.

5. The system does not integrate with electronic health records or pharmacy systems.

6. Power supply is dependent on continuous USB connection; no battery backup is included in the current design.

### 1.5 Significance of the Study

The development of the SmartMed system holds significant value for various stakeholders:

**For Patients:**
The system provides an affordable and easy-to-use solution for medication management, reducing the cognitive burden of remembering medication times and doses. The customizable alarm features accommodate individual hearing preferences and attention needs.

**For Caregivers and Family Members:**
The mobile application enables remote monitoring of medication schedules, providing peace of mind and the ability to verify that medications are being dispensed as scheduled without physical presence.

**For Healthcare Providers:**
Improved medication adherence can lead to better treatment outcomes, reduced hospital readmissions, and more effective management of chronic conditions.

**For Researchers and Developers:**
This study contributes to the body of knowledge on IoT applications in healthcare, providing a reference design for affordable medication management systems that can be replicated or enhanced by future researchers.

**For the Academic Community:**
The project demonstrates the practical application of embedded systems, mobile development, and IoT concepts in solving real-world healthcare challenges.

### 1.6 Definition of Terms

**ESP32** - A low-cost, low-power system-on-chip microcontroller with integrated WiFi and Bluetooth capabilities, widely used in IoT applications.

**Firmware** - Permanent software programmed into the microcontroller that controls hardware operations and communication protocols.

**IoT (Internet of Things)** - A network of physical devices embedded with sensors, software, and connectivity enabling data exchange and remote control.

**Medication Adherence** - The extent to which patients take medications as prescribed by their healthcare providers.

**NVS (Non-Volatile Storage)** - A storage mechanism in ESP32 that retains data even when power is removed.

**REST API (Representational State Transfer Application Programming Interface)** - A software architectural style for creating web services that allow systems to communicate over HTTP.

**React Native** - A JavaScript framework for building native mobile applications for iOS and Android platforms.

**Servo Motor** - A rotary actuator that allows precise control of angular position, commonly used in robotics and automation.

**WiFi Access Point (AP) Mode** - A configuration where a device creates its own wireless network, allowing other devices to connect directly to it.

---

## CHAPTER 2: REVIEW OF RELATED LITERATURE

### 2.1 Introduction

This chapter presents a comprehensive review of existing literature, studies, and technologies relevant to the development of automated medication dispensing systems. The review covers theoretical foundations, related studies, existing systems, and the technologies employed in the SmartMed project.

### 2.2 Theoretical Framework

#### 2.2.1 Medication Adherence Theory

Medication adherence, also known as compliance, refers to the degree to which patients correctly follow medical advice regarding timing, dosage, and frequency of medication intake (Osterberg & Blaschke, 2005). The WHO identifies five dimensions affecting adherence: social and economic factors, healthcare system factors, condition-related factors, therapy-related factors, and patient-related factors.

The Health Belief Model (HBM), developed by Rosenstock (1966), suggests that health-related behaviors are influenced by perceived susceptibility, perceived severity, perceived benefits, perceived barriers, cues to action, and self-efficacy. Technological interventions like automated dispensers serve as external cues to action and reduce perceived barriers by simplifying the medication-taking process.

#### 2.2.2 Internet of Things in Healthcare

The Internet of Things represents a paradigm shift in computing, enabling everyday objects to collect and exchange data through embedded sensors and network connectivity (Atzori et al., 2010). In healthcare, IoT applications range from remote patient monitoring to smart medical devices that automate clinical processes.

According to Dimitrov (2016), IoT in healthcare offers benefits including continuous monitoring, preventive care, reduced costs, and improved patient engagement. The integration of microcontrollers with wireless communication protocols enables the development of smart health devices that can operate autonomously while remaining connected to broader healthcare ecosystems.

#### 2.2.3 Embedded Systems Design

Embedded systems are specialized computing systems designed to perform dedicated functions within larger mechanical or electrical systems (Lee & Seshia, 2017). The design of embedded systems for healthcare applications requires consideration of reliability, real-time performance, power efficiency, and user safety.

The ESP32 microcontroller, developed by Espressif Systems, has emerged as a popular platform for IoT applications due to its dual-core processor, integrated WiFi and Bluetooth, and extensive peripheral support (Espressif Systems, 2023). Its low power consumption and affordable price point make it suitable for consumer healthcare devices.

### 2.3 Review of Related Studies

#### 2.3.1 Automated Medication Dispensing Systems

Aldeer et al. (2018) conducted a comprehensive survey of smart pill dispensers and medication monitoring technologies. Their review identified key features of effective systems, including automated dispensing, reminder notifications, adherence tracking, and connectivity for remote monitoring. The study emphasized the importance of user-centered design in developing solutions for elderly populations.

Mertens et al. (2018) developed an electronic medication management system for community-dwelling older adults. Their study demonstrated that automated dispensing systems could significantly improve medication adherence rates compared to traditional pill organizers. However, they noted that system complexity and technical difficulties remained barriers to adoption.

Vasilescu et al. (2020) designed an IoT-based smart pill dispenser using Arduino and GSM communication. Their system featured scheduled dispensing with SMS notifications to caregivers. While effective, the reliance on cellular communication increased operating costs and complexity compared to WiFi-based solutions.

#### 2.3.2 Mobile Health Applications

Hamine et al. (2015) reviewed the effectiveness of mobile health (mHealth) interventions on chronic disease self-management. Their meta-analysis found that mobile applications significantly improved medication adherence, particularly when combined with reminder features and easy-to-use interfaces.

Peng et al. (2016) examined the design considerations for medication reminder applications for elderly users. Key findings included the importance of large text, simple navigation, audio alerts with adjustable volume, and minimal steps required to complete tasks. These principles inform the user interface design of mobile applications intended for medication management.

#### 2.3.3 ESP32-Based Healthcare Projects

Santos et al. (2019) developed an ESP32-based health monitoring system that collected vital signs and transmitted data to a cloud platform. Their work demonstrated the capability of ESP32 to handle multiple sensor inputs while maintaining reliable WiFi connectivity, validating its suitability for healthcare IoT applications.

Kumar and Sharma (2021) implemented a smart medicine box using ESP32 with mobile application control. Their system featured compartmentalized storage with LED indicators and buzzer alarms. The study reported positive user feedback regarding ease of use and reliability, though they recommended additional features such as customizable alarm patterns.

### 2.4 Review of Existing Systems

#### 2.4.1 Commercial Products

**Hero Automatic Pill Dispenser**
Hero is a commercial automatic pill dispenser that sorts, stores, and dispenses up to 10 different medications. The device connects to a mobile application for schedule management and adherence tracking. While comprehensive, Hero's price point (approximately $500 plus monthly subscription fees) limits accessibility for many potential users.

**MedMinder Pill Dispenser**
MedMinder offers a connected pill dispenser with cellular connectivity and caregiver alerts. The system features locked compartments to prevent accidental double-dosing. However, the proprietary hardware and subscription model create ongoing costs that may be prohibitive for some users.

**Philips Automated Medication Dispensing Service**
Philips provides an enterprise-level medication dispensing solution targeting healthcare facilities. While highly reliable and feature-rich, the system is designed for institutional use rather than home-based personal medication management.

#### 2.4.2 Open-Source Projects

Several open-source medication dispenser projects exist on platforms such as GitHub and Instructables. These projects typically utilize Arduino or Raspberry Pi platforms with servo-controlled dispensing mechanisms. While providing accessible starting points for development, most lack comprehensive mobile application integration and persistent storage features.

### 2.5 Technology Review

#### 2.5.1 ESP32 Microcontroller

The ESP32 is a feature-rich microcontroller developed by Espressif Systems, offering:
- Dual-core Xtensa LX6 processor operating at up to 240 MHz
- 520 KB SRAM and support for external flash memory
- Integrated 802.11 b/g/n WiFi and Bluetooth 4.2
- Multiple GPIO pins supporting PWM, I2C, SPI, and UART interfaces
- Non-volatile storage (NVS) for persistent data retention
- Low power consumption suitable for battery-operated applications

The ESP32's combination of processing power, connectivity, and peripheral support makes it an ideal platform for IoT healthcare devices (Maier et al., 2017).

#### 2.5.2 Servo Motors in Medical Devices

Servo motors are widely used in medical device automation due to their precise position control and reliability. In medication dispensers, servo motors typically control rotary mechanisms that align medication compartments with dispensing openings (Chen et al., 2019).

The SG90 servo motor, commonly used in hobbyist and prototype applications, offers:
- 180-degree rotation range
- Position accuracy within 1 degree
- Lightweight construction (9g)
- Operating voltage of 4.8-6V compatible with microcontroller logic levels

#### 2.5.3 React Native Mobile Development

React Native, developed by Meta (formerly Facebook), enables the creation of native mobile applications using JavaScript and React paradigms. Key advantages include:
- Cross-platform development for iOS and Android from a single codebase
- Native performance through direct rendering to platform-specific UI components
- Large ecosystem of third-party libraries and community support
- Hot reloading for rapid development iteration

For healthcare applications, React Native provides the accessibility features and responsive design capabilities necessary for creating user-friendly interfaces for diverse patient populations (Eisenman, 2016).

#### 2.5.4 WiFi Direct Communication

WiFi Access Point mode enables direct communication between devices without requiring existing network infrastructure. This approach offers several advantages for medical devices:
- Independence from home network availability or configuration
- Simplified setup process for non-technical users
- Consistent connection behavior regardless of environment
- Enhanced privacy by keeping health data on a local network

### 2.6 Synthesis

The literature review reveals a clear need for affordable, user-friendly medication dispensing systems that combine automation with mobile connectivity. While commercial solutions offer comprehensive features, their high costs limit accessibility. Open-source projects provide starting points but often lack the polish and reliability needed for healthcare applications.

The SmartMed system addresses these gaps by:
1. Utilizing affordable, readily available components (ESP32, SG90 servo)
2. Implementing comprehensive mobile application features for schedule management and monitoring
3. Providing customizable alarm options to accommodate individual user needs
4. Ensuring data persistence through non-volatile storage
5. Simplifying connectivity through WiFi Access Point mode

The combination of established technologies (ESP32, React Native, servo motors) with user-centered design principles positions SmartMed as a practical contribution to medication adherence technology.

---

## CHAPTER 3: METHODOLOGY

### 3.1 Introduction

This chapter presents the methodology employed in the design, development, and evaluation of the SmartMed automated medication dispensing system. The chapter covers the research design, system architecture, hardware design, software development, and testing procedures.

### 3.2 Research Design

This study employs a developmental research design, focusing on the systematic design, development, and evaluation of an innovative technological solution. The development process follows the iterative prototyping model, allowing for continuous refinement based on testing feedback.

The methodology consists of the following phases:
1. **Requirements Analysis**: Identification of functional and non-functional requirements through literature review and stakeholder analysis
2. **System Design**: Architecture design for hardware and software components
3. **Implementation**: Hardware fabrication and software development
4. **Testing**: Functional testing, integration testing, and user acceptance evaluation
5. **Documentation**: Technical documentation and research paper preparation

### 3.3 System Architecture

#### 3.3.1 Overall System Design

The SmartMed system consists of two primary components:
1. **Hardware Unit**: The physical dispensing device containing the microcontroller, servo motor, buzzer, and medication compartments
2. **Mobile Application**: Android application for schedule management, device control, and status monitoring

Communication between components occurs via HTTP protocol over a WiFi connection established in Access Point mode by the ESP32.

```
┌─────────────────────────────────────────────────────────────────┐
│                      SmartMed System Architecture                │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌──────────────────┐         WiFi AP          ┌────────────┐  │
│   │   Mobile App     │◄─────────────────────────►│   ESP32    │  │
│   │  (React Native)  │       192.168.4.1        │ Controller │  │
│   └──────────────────┘                          └─────┬──────┘  │
│                                                       │         │
│                                              ┌────────┴───────┐ │
│                                              │   Peripherals  │ │
│                                              │  ┌───────────┐ │ │
│                                              │  │   Servo   │ │ │
│                                              │  │  (GPIO18) │ │ │
│                                              │  └───────────┘ │ │
│                                              │  ┌───────────┐ │ │
│                                              │  │  Buzzer   │ │ │
│                                              │  │  (GPIO19) │ │ │
│                                              │  └───────────┘ │ │
│                                              │  ┌───────────┐ │ │
│                                              │  │   LED     │ │ │
│                                              │  │  (GPIO2)  │ │ │
│                                              │  └───────────┘ │ │
│                                              │  ┌───────────┐ │ │
│                                              │  │  Button   │ │ │
│                                              │  │  (GPIO4)  │ │ │
│                                              │  └───────────┘ │ │
│                                              └────────────────┘ │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

#### 3.3.2 Communication Protocol

The system utilizes a RESTful HTTP API for all device-application communication. Key endpoints include:

| Endpoint | Method | Description |
|----------|--------|-------------|
| /ping | GET | Connection health check |
| /api/schedules | GET | Retrieve all schedules |
| /api/schedules | POST | Create new schedule |
| /api/schedules/{id} | DELETE | Delete schedule |
| /api/schedules/{id} | PATCH | Toggle schedule enabled/disabled |
| /api/dispense | POST | Trigger manual dispensing |
| /api/alarm/settings | GET | Retrieve alarm configuration |
| /api/alarm/settings | POST | Update alarm configuration |
| /api/alarm/test | GET | Test alarm without dispensing |
| /api/status | GET | Get device status |
| /api/time | POST | Synchronize device time |

### 3.4 Hardware Design

#### 3.4.1 Components List

| Component | Specification | Purpose |
|-----------|--------------|---------|
| ESP32-WROOM-32 | Dual-core 240MHz, 4MB Flash | Main controller |
| SG90 Servo Motor | 180°, 4.8-6V, 1.8kg/cm torque | Disk rotation |
| Piezoelectric Buzzer | 5V, 85dB | Audio alerts |
| LED | 5mm, 3.3V | Visual indicator |
| Push Button | Momentary, NO | User acknowledgment |
| Medication Disk | 5 compartments, 72° spacing | Medication storage |
| USB Cable | Type-C/Micro-B | Power supply |

#### 3.4.2 Circuit Design

**Pin Assignments:**
- GPIO 18: Servo motor PWM signal
- GPIO 19: Buzzer output
- GPIO 2: LED output (built-in LED)
- GPIO 4: Button input (with internal pull-up)

**Wiring Diagram:**

```
                    ESP32 DevKit
                   ┌───────────────┐
                   │               │
         ┌─────────┤ GPIO 18       │
         │         │               │
    Servo│         │ GPIO 19 ──────┼──────┐
    Motor│         │               │      │
         │         │ GPIO 2  ──────┼───┐  │
    ┌────┴────┐    │               │   │  │
    │  SG90   │    │ GPIO 4  ──────┼─┐ │  │
    │ Orange  │←───┤ (Signal)      │ │ │  │
    │ Red ────┼────┤ 5V            │ │ │  │
    │ Brown ──┼────┤ GND           │ │ │  │
    └─────────┘    │               │ │ │  │
                   │ GND ──────────┼─┴─┴──┴─┐
                   │               │        │
                   │ 3.3V ─────────┼──┐     │
                   └───────────────┘  │     │
                                      │     │
    ┌─────────┐    ┌─────────┐       │     │
    │ Buzzer  │    │  Button │       │     │
    │    +  ──┼────┤    +  ──┼───────┘     │
    │    -  ──┼────┤    -  ──┼─────────────┘
    └─────────┘    └─────────┘
    
    ┌─────────┐
    │   LED   │
    │    +  ──┼── GPIO 2 (Built-in)
    │    -  ──┼── GND
    └─────────┘
```

#### 3.4.3 Mechanical Design

The medication dispensing mechanism consists of a rotating disk with five compartments, positioned above a fixed base with a single dispensing opening. The servo motor rotates the disk in 36-degree increments to align each compartment with the dispensing slot.

**Dispensing Sequence:**
1. Home position: 0° (no compartment aligned)
2. Slot 1: 36° rotation
3. Slot 2: 72° rotation
4. Slot 3: 108° rotation
5. Slot 4: 144° rotation
6. Slot 5: 180° rotation
7. Auto-reset to home position (0°)

### 3.5 Software Development

#### 3.5.1 Firmware Development

The ESP32 firmware is developed using the Arduino framework with PlatformIO as the build system. Key libraries utilized include:

- **ESP32Servo**: PWM-based servo control
- **ArduinoJson**: JSON parsing and serialization
- **Preferences**: Non-volatile storage operations
- **WiFi**: Access point configuration
- **WebServer**: HTTP server implementation

**Firmware Features:**
- WiFi Access Point initialization (SSID: SmartMed_Device)
- HTTP API endpoint handlers
- Schedule management with time-based triggering
- Configurable alarm patterns (Standard, Gentle, Urgent, Melody)
- Persistent storage for schedules and settings
- Real-time clock simulation using millis()

**Alarm Pattern Implementation:**

```cpp
// Pattern 0: Standard - Regular beeps
void playStandardBeep() {
  buzz(150);
  delay(100);
}

// Pattern 1: Gentle - Soft double beep
void playGentleBeep() {
  buzz(50);
  delay(50);
  buzz(50);
  delay(300);
}

// Pattern 2: Urgent - Rapid triple beep
void playUrgentBeep() {
  for (int i = 0; i < 3; i++) {
    buzz(100);
    delay(50);
  }
  delay(200);
}

// Pattern 3: Melody - Musical ascending tones
void playMelodyBeep() {
  tone(BUZZER_PIN, 523, 150); // C5
  delay(200);
  tone(BUZZER_PIN, 659, 150); // E5
  delay(200);
  tone(BUZZER_PIN, 784, 150); // G5
  delay(300);
}
```

#### 3.5.2 Mobile Application Development

The mobile application is developed using React Native (version 0.72.6) with TypeScript for type safety. The application architecture follows a component-based design with centralized state management.

**Application Structure:**
```
SmartMedApp/
├── src/
│   ├── components/      # Reusable UI components
│   ├── screens/         # Main application screens
│   │   ├── HomeScreen.tsx
│   │   ├── ScheduleScreen.tsx
│   │   ├── AddScheduleScreen.tsx
│   │   ├── SettingsScreen.tsx
│   │   └── DeviceConnectionScreen.tsx
│   ├── services/        # API and device services
│   │   ├── HTTPService.ts
│   │   └── DeviceService.ts
│   ├── config/          # Configuration files
│   └── hooks/           # Custom React hooks
├── android/             # Android native code
└── package.json         # Dependencies
```

**Key Dependencies:**
- axios: HTTP client for API communication
- @react-navigation: Screen navigation
- react-native-vector-icons: UI icons
- @react-native-async-storage: Local data persistence

**Screen Descriptions:**

| Screen | Purpose |
|--------|---------|
| HomeScreen | Dashboard displaying device status and upcoming schedules |
| ScheduleScreen | List view of all medication schedules |
| AddScheduleScreen | Form for creating/editing schedules |
| SettingsScreen | Device settings, alarm configuration, and testing |
| DeviceConnectionScreen | WiFi connection management |

### 3.6 Data Management

#### 3.6.1 Schedule Data Structure

```json
{
  "id": 1,
  "name": "Morning Medication",
  "hour": 8,
  "minute": 0,
  "enabled": true,
  "interval": 0,
  "lastDispensed": 0,
  "dispensedToday": false
}
```

#### 3.6.2 Alarm Settings Structure

```json
{
  "duration": 30,
  "pattern": 0,
  "patterns": ["Standard", "Gentle", "Urgent", "Melody"]
}
```

#### 3.6.3 Storage Implementation

The ESP32 utilizes the Preferences library for non-volatile storage:

- **Namespace "schedules"**: Stores medication schedule data
- **Namespace "alarm"**: Stores alarm duration and pattern settings
- **Namespace "device"**: Stores device configuration

Data is automatically loaded on device startup and saved after each modification.

### 3.7 Testing Procedures

#### 3.7.1 Unit Testing

Individual component testing includes:
- Servo motor range of motion verification (0-180°)
- Buzzer functionality across all patterns
- Button debouncing and response time
- LED illumination under various conditions
- WiFi AP connectivity establishment

#### 3.7.2 Integration Testing

System integration tests verify:
- API endpoint response accuracy
- Schedule creation and storage persistence
- Time synchronization between app and device
- Alarm triggering at scheduled times
- Dispensing mechanism activation sequence

#### 3.7.3 Functional Testing

| Test Case | Description | Expected Result |
|-----------|-------------|-----------------|
| TC01 | Create new schedule via app | Schedule saved and displayed |
| TC02 | Trigger scheduled dispense | Servo rotates, alarm sounds |
| TC03 | Change alarm pattern | New pattern plays on test |
| TC04 | Adjust alarm duration | Alarm plays for specified time |
| TC05 | Delete schedule | Schedule removed from list |
| TC06 | Device restart | Settings and schedules persist |
| TC07 | Manual dispense | Immediate servo rotation |
| TC08 | Button acknowledgment | Alarm stops when pressed |

#### 3.7.4 User Acceptance Testing

User acceptance testing will be conducted with a sample of potential users to evaluate:
- Ease of initial setup
- Intuitiveness of mobile application interface
- Audibility of alarm patterns
- Overall satisfaction with system functionality

### 3.8 Development Tools

| Tool | Purpose |
|------|---------|
| Visual Studio Code | Code editor |
| PlatformIO | ESP32 build and upload |
| Android Studio | Android SDK and emulator |
| Node.js | React Native development |
| Git | Version control |
| Serial Monitor | Firmware debugging |

### 3.9 Ethical Considerations

The development of SmartMed considers the following ethical aspects:

1. **User Privacy**: The system operates locally without cloud connectivity, ensuring medication schedules remain private.

2. **Safety**: The system provides reminders and assistance but does not replace professional medical advice or monitoring.

3. **Accessibility**: The mobile application design considers elderly users with larger text, simple navigation, and customizable audio alerts.

4. **Data Security**: WiFi Access Point mode with password protection prevents unauthorized access to device settings.

### 3.10 Summary

This chapter presented the methodology for developing the SmartMed automated medication dispensing system. The developmental research design guides the systematic creation of hardware and software components, with iterative testing ensuring functionality and reliability. The combination of ESP32 microcontroller, servo-based dispensing mechanism, and React Native mobile application provides a comprehensive solution for medication management that addresses the gaps identified in existing systems.

---

## REFERENCES

Aldeer, M., Javanmard, M., & Martin, R. P. (2018). A review of medication adherence monitoring technologies. *Applied System Innovation*, 1(2), 14.

Atzori, L., Iera, A., & Morabito, G. (2010). The internet of things: A survey. *Computer Networks*, 54(15), 2787-2805.

Chen, X., Wang, Y., & Li, Z. (2019). Design of intelligent medication dispensing system based on Arduino. *Journal of Physics: Conference Series*, 1302(2), 022043.

Dimitrov, D. V. (2016). Medical internet of things and big data in healthcare. *Healthcare Informatics Research*, 22(3), 156-163.

Eisenman, B. (2016). *Learning React Native: Building Native Mobile Apps with JavaScript*. O'Reilly Media.

Espressif Systems. (2023). *ESP32 Series Datasheet*. Retrieved from https://www.espressif.com/

Hamine, S., Gerber, E., Larsen, M., & Eapen, Z. J. (2015). Impact of mHealth chronic disease management on treatment adherence and patient outcomes: A systematic review. *Journal of Medical Internet Research*, 17(2), e52.

Kumar, A., & Sharma, R. (2021). Smart medicine box using ESP32 with mobile application. *International Journal of Engineering Research & Technology*, 10(5), 342-347.

Lee, E. A., & Seshia, S. A. (2017). *Introduction to Embedded Systems: A Cyber-Physical Systems Approach*. MIT Press.

Maier, A., Sharp, A., & Vagapov, Y. (2017). Comparative analysis and practical implementation of the ESP32 microcontroller module for the internet of things. *Internet Technologies and Applications (ITA)*, 143-148.

Mertens, M., Vandenbulcke, S., Brugnaro, S., & Spinewine, A. (2018). Electronic medication management systems in older adults: A systematic review. *Drugs & Aging*, 35(10), 893-905.

Osterberg, L., & Blaschke, T. (2005). Adherence to medication. *New England Journal of Medicine*, 353(5), 487-497.

Peng, Y., Wang, R., & Zhang, H. (2016). Design of medication reminder app for elderly based on user experience. *International Conference on Human-Computer Interaction*, 423-432.

Rosenstock, I. M. (1966). Why people use health services. *Milbank Memorial Fund Quarterly*, 44(3), 94-127.

Santos, J., Rodrigues, J., Silva, B., & Casal, J. (2019). An IoT-based mobile gateway for intelligent personal assistants on mobile health environments. *Journal of Network and Computer Applications*, 71, 194-204.

Vasilescu, I., Popescu, D., & Stoica, F. (2020). Smart pill dispenser: IoT solution for elderly medication management. *E-Health and Bioengineering Conference (EHB)*, 1-4.

World Health Organization. (2003). *Adherence to Long-Term Therapies: Evidence for Action*. Geneva: WHO.

---

## APPENDICES

### Appendix A: ESP32 Pin Configuration

| GPIO | Function | Description |
|------|----------|-------------|
| 18 | PWM Output | Servo motor control |
| 19 | Digital Output | Buzzer |
| 2 | Digital Output | Built-in LED |
| 4 | Digital Input | Push button (pull-up) |

### Appendix B: API Endpoint Documentation

Detailed API documentation with request/response examples is available in the project repository at `/esp32-firmware/API_REFERENCE.md`.

### Appendix C: Mobile Application Screenshots

(To be added during final documentation)

### Appendix D: Bill of Materials

| Item | Quantity | Unit Price | Total |
|------|----------|------------|-------|
| ESP32 DevKit | 1 | ₱350 | ₱350 |
| SG90 Servo Motor | 1 | ₱85 | ₱85 |
| Piezoelectric Buzzer | 1 | ₱25 | ₱25 |
| Push Button | 1 | ₱10 | ₱10 |
| Jumper Wires | 10 | ₱5 | ₱50 |
| USB Cable | 1 | ₱100 | ₱100 |
| 3D Printed Enclosure | 1 | ₱500 | ₱500 |
| **Total** | | | **₱1,120** |

---

*Document prepared for academic purposes*
*SmartMed Project - 2026*
