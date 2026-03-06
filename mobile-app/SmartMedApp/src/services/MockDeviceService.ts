/**
 * Mock Device Service for testing without ESP32 hardware
 * Toggle MOCK_MODE to true to enable mock connections
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const MOCK_MODE_KEY = '@smartmed_mock_mode';

// Dynamic mock mode - reads from AsyncStorage
let _mockModeEnabled = false; // Default to FALSE for real device testing
let _isInitialized = false;

export async function getMockMode(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(MOCK_MODE_KEY);
    const mode = value !== null ? JSON.parse(value) : false; // Default FALSE for real device
    _mockModeEnabled = mode;
    _isInitialized = true;
    return mode;
  } catch (error) {
    // Silent fallback - no console errors
    return false; // Default FALSE for real device
  }
}

export async function setMockMode(enabled: boolean): Promise<void> {
  try {
    _mockModeEnabled = enabled;
    await AsyncStorage.setItem(MOCK_MODE_KEY, JSON.stringify(enabled));
  } catch (error) {
    // Silent error - will be logged by caller
    throw error;
  }
}

// Initialize mock mode from storage on first import
if (!_isInitialized) {
  getMockMode();
}

// Synchronous getter for immediate use (uses cached value)
export const MOCK_MODE = (): boolean => _mockModeEnabled;

interface MockSchedule {
  id: number;
  name: string;
  hour: number;
  minute: number;
  enabled: boolean;
  interval: number;
  pillCount: number;
  slot: number;
  lastDispensed?: Date;
}

class MockDeviceService {
  private mockSchedules: MockSchedule[] = [
    {
      id: 1,
      name: 'Morning Vitamins',
      hour: 8,
      minute: 0,
      enabled: true,
      interval: 24,
      pillCount: 1,
      slot: 1,
      lastDispensed: new Date(Date.now() - 3600000), // 1 hour ago
    },
    {
      id: 2,
      name: 'Afternoon Medication',
      hour: 14,
      minute: 30,
      enabled: true,
      interval: 12,
      pillCount: 1,
      slot: 2,
      lastDispensed: new Date(Date.now() - 7200000), // 2 hours ago
    },
    {
      id: 3,
      name: 'Evening Dose',
      hour: 20,
      minute: 0,
      enabled: false,
      interval: 24,
      pillCount: 1,
      slot: 1,
    },
    {
      id: 4,
      name: 'Blood Pressure Pills',
      hour: 12,
      minute: 0,
      enabled: true,
      interval: 24,
      pillCount: 1,
      slot: 2,
    },
  ];

  private mockWifiConnected = false; // Start disconnected
  private mockBleConnected = false;
  private mockBatteryLevel = 85;
  private mockSignalStrength = 72;
  private nextScheduleId = 5;

  // Simulate network delay
  private delay(ms: number = 500): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async connectViaWiFi(): Promise<boolean> {
    console.log('[MOCK] Connecting via WiFi...');
    await this.delay(1000);
    
    if (this.mockBleConnected) {
      console.log('[MOCK] Disconnecting BLE first...');
      this.mockBleConnected = false;
    }
    
    this.mockWifiConnected = true;
    console.log('[MOCK] WiFi connected successfully');
    return true;
  }

  async connectViaBluetooth(deviceId: string): Promise<boolean> {
    console.log('[MOCK] Connecting via Bluetooth...', deviceId);
    await this.delay(1500);
    
    if (this.mockWifiConnected) {
      console.log('[MOCK] Disconnecting WiFi first...');
      this.mockWifiConnected = false;
    }
    
    this.mockBleConnected = true;
    console.log('[MOCK] Bluetooth connected successfully');
    return true;
  }

  async disconnectWiFi(): Promise<void> {
    console.log('[MOCK] Disconnecting WiFi...');
    await this.delay(300);
    this.mockWifiConnected = false;
  }

  async disconnectBLE(): Promise<void> {
    console.log('[MOCK] Disconnecting Bluetooth...');
    await this.delay(300);
    this.mockBleConnected = false;
  }

  async scanBluetoothDevices(): Promise<any[]> {
    console.log('[MOCK] Scanning for Bluetooth devices...');
    await this.delay(2000);
    
    return [
      {
        id: 'mock-device-001',
        name: 'SmartMed Device (Mock)',
        rssi: -45,
      },
      {
        id: 'mock-device-002',
        name: 'SmartMed Backup (Mock)',
        rssi: -67,
      },
    ];
  }

  getConnectionType(): 'wifi' | 'bluetooth' | 'none' {
    if (this.mockWifiConnected) return 'wifi';
    if (this.mockBleConnected) return 'bluetooth';
    return 'none';
  }

  isWiFiConnected(): boolean {
    return this.mockWifiConnected;
  }

  isBLEConnected(): boolean {
    return this.mockBleConnected;
  }

  async getSchedules(): Promise<MockSchedule[]> {
    console.log('[MOCK] Fetching schedules...');
    
    if (!this.mockWifiConnected && !this.mockBleConnected) {
      throw new Error('No connection available');
    }

    if (!this.mockWifiConnected) {
      throw new Error('Viewing schedules requires WiFi Direct connection');
    }

    await this.delay(500);
    return [...this.mockSchedules];
  }

  async addSchedule(schedule: Omit<MockSchedule, 'id'>): Promise<void> {
    console.log('[MOCK] Adding schedule...', schedule);
    
    if (!this.mockWifiConnected && !this.mockBleConnected) {
      throw new Error('No connection available');
    }

    await this.delay(600);
    
    this.mockSchedules.push({
      ...schedule,
      id: this.nextScheduleId++,
    });
    
    console.log('[MOCK] Schedule added successfully');
  }

  async deleteSchedule(id: number): Promise<void> {
    console.log('[MOCK] Deleting schedule...', id);
    
    if (!this.mockWifiConnected) {
      throw new Error('Deleting schedules requires WiFi Direct connection');
    }

    await this.delay(400);
    
    const index = this.mockSchedules.findIndex(s => s.id === id);
    if (index !== -1) {
      this.mockSchedules.splice(index, 1);
      console.log('[MOCK] Schedule deleted successfully');
    }
  }

  async toggleSchedule(id: number, enabled: boolean): Promise<void> {
    console.log('[MOCK] Toggling schedule...', id, enabled);
    
    if (!this.mockWifiConnected && !this.mockBleConnected) {
      throw new Error('No connection available');
    }

    await this.delay(300);
    
    const schedule = this.mockSchedules.find(s => s.id === id);
    if (schedule) {
      schedule.enabled = enabled;
      console.log('[MOCK] Schedule toggled successfully');
    }
  }

  async clearSchedules(): Promise<void> {
    console.log('[MOCK] Clearing all schedules...');
    
    if (!this.mockWifiConnected) {
      throw new Error('Clearing schedules requires WiFi Direct connection');
    }

    await this.delay(500);
    this.mockSchedules = [];
    console.log('[MOCK] All schedules cleared');
  }

  async dispense(slot: number = 1): Promise<void> {
    console.log(`[MOCK] Dispensing from slot ${slot}...`);
    
    if (!this.mockWifiConnected && !this.mockBleConnected) {
      throw new Error('No connection available');
    }

    await this.delay(2000); // Simulate mechanical dispensing time
    console.log(`[MOCK] Slot ${slot} dispensed successfully`);
  }

  async getStatus(): Promise<any> {
    console.log('[MOCK] Fetching device status...');
    
    if (!this.mockWifiConnected && !this.mockBleConnected) {
      throw new Error('No connection available');
    }

    await this.delay(300);
    
    // Simulate dynamic device state
    const states = [0, 0, 0, 1, 0]; // Mostly idle, occasionally in alarm
    const randomState = states[Math.floor(Math.random() * states.length)];
    
    return {
      state: randomState,
      alarmActive: randomState === 1,
      slots: 2,
      scheduleCount: this.mockSchedules.filter(s => s.enabled).length,
      connected: true,
      tofSensorReady: true,
      tofDistance: Math.floor(Math.random() * 100) + 20, // 20-120mm random distance
      medicineTakenByTOF: Math.random() > 0.7, // 30% chance medicine was taken
    };
  }

  async getBatteryStatus(): Promise<{level: number; voltage: number; health: number}> {
    console.log('[MOCK] Fetching battery status...');
    
    if (!this.mockWifiConnected) {
      throw new Error('Battery status requires WiFi Direct connection');
    }

    await this.delay(300);
    
    // Simulate battery drain
    this.mockBatteryLevel = Math.max(20, this.mockBatteryLevel - Math.random() * 2);
    
    return {
      level: Math.round(this.mockBatteryLevel),
      voltage: 3.7 + (this.mockBatteryLevel / 100) * 0.5,
      health: 95,
    };
  }

  async getWiFiSignalStrength(): Promise<number> {
    console.log('[MOCK] Fetching WiFi signal strength...');
    await this.delay(200);
    
    // Simulate signal fluctuation
    this.mockSignalStrength = Math.max(40, Math.min(95, this.mockSignalStrength + (Math.random() - 0.5) * 10));
    
    return Math.round(this.mockSignalStrength);
  }

  async getDeviceInfo(): Promise<any> {
    console.log('[MOCK] Fetching device info...');
    
    if (!this.mockWifiConnected) {
      throw new Error('Device info requires WiFi Direct connection');
    }

    await this.delay(400);
    
    return {
      firmware: 'v1.2.3-mock',
      hardware: 'ESP32-DEV-MOCK',
      uptime: Math.floor(Date.now() / 1000 - Math.random() * 86400),
      freeMemory: 45000 + Math.floor(Math.random() * 5000),
      deviceId: 'MOCK-SMARTMED-001',
    };
  }

  async testAlarm(): Promise<void> {
    console.log('[MOCK] Testing alarm...');
    
    if (!this.mockWifiConnected) {
      throw new Error('Alarm test requires WiFi Direct connection');
    }

    await this.delay(1000);
    console.log('[MOCK] Alarm test completed - beep beep!');
  }

  async testMotor(): Promise<void> {
    console.log('[MOCK] Testing motor...');
    
    if (!this.mockWifiConnected) {
      throw new Error('Motor test requires WiFi Direct connection');
    }

    await this.delay(1500);
    console.log('[MOCK] Motor test completed - whirr!');
  }

  async checkFirmwareUpdate(): Promise<boolean> {
    console.log('[MOCK] Checking for firmware updates...');
    
    if (!this.mockWifiConnected) {
      throw new Error('Firmware check requires WiFi Direct connection');
    }

    await this.delay(1000);
    
    // 30% chance of update available for testing
    const updateAvailable = Math.random() < 0.3;
    console.log('[MOCK] Update available:', updateAvailable);
    return updateAvailable;
  }

  async updateFirmware(): Promise<void> {
    console.log('[MOCK] Starting firmware update...');
    
    if (!this.mockWifiConnected) {
      throw new Error('Firmware update requires WiFi Direct connection');
    }

    // Simulate download and installation
    await this.delay(5000);
    console.log('[MOCK] Firmware updated successfully to v1.2.4-mock');
  }

  getFeatureAvailability(): Record<string, boolean> {
    const connectionType = this.getConnectionType();
    
    return {
      // WiFi features
      viewSchedules: connectionType === 'wifi',
      addSchedule: connectionType !== 'none',
      deleteSchedule: connectionType === 'wifi',
      toggleSchedule: connectionType !== 'none',
      clearSchedules: connectionType === 'wifi',
      
      // Control features
      manualDispense: connectionType !== 'none',
      
      // Info features
      batteryStatus: connectionType === 'wifi',
      deviceInfo: connectionType === 'wifi',
      signalStrength: connectionType === 'wifi',
      
      // Testing features
      testAlarm: connectionType === 'wifi',
      testMotor: connectionType === 'wifi',
      
      // Update features
      firmwareUpdate: connectionType === 'wifi',
    };
  }

  enableAutoSync(): void {
    console.log('[MOCK] Auto-sync enabled');
  }

  disableAutoSync(): void {
    console.log('[MOCK] Auto-sync disabled');
  }

  // Helper methods for testing
  resetMockData(): void {
    console.log('[MOCK] Resetting mock data...');
    this.mockWifiConnected = false;
    this.mockBleConnected = false;
    this.mockBatteryLevel = 85;
    this.mockSignalStrength = 72;
    this.mockSchedules = [
      {
        id: 1,
        name: 'Morning Vitamins',
        hour: 8,
        minute: 0,
        enabled: true,
        interval: 24,
        pillCount: 2,
        lastDispensed: new Date(Date.now() - 3600000),
      },
      {
        id: 2,
        name: 'Afternoon Medication',
        hour: 14,
        minute: 30,
        enabled: true,
        interval: 12,
        pillCount: 1,
        lastDispensed: new Date(Date.now() - 7200000),
      },
      {
        id: 3,
        name: 'Evening Dose',
        hour: 20,
        minute: 0,
        enabled: false,
        interval: 24,
        pillCount: 1,
      },
      {
        id: 4,
        name: 'Blood Pressure Pills',
        hour: 12,
        minute: 0,
        enabled: true,
        interval: 24,
        pillCount: 1,
      },
    ];
    this.nextScheduleId = 5;
  }

  setMockBatteryLevel(level: number): void {
    this.mockBatteryLevel = Math.max(0, Math.min(100, level));
    console.log('[MOCK] Battery level set to:', this.mockBatteryLevel);
  }

  setMockSignalStrength(strength: number): void {
    this.mockSignalStrength = Math.max(0, Math.min(100, strength));
    console.log('[MOCK] Signal strength set to:', this.mockSignalStrength);
  }

  // Mock calibration methods
  private mockCalibration = {
    slot1: { homeAngle: 0, dispenseAngle: 180, holdTime: 500, moveDelay: 500, jiggleAngle: 15, jiggleCount: 5, jiggleDelay: 150 },
    slot2: { homeAngle: 0, dispenseAngle: 180, holdTime: 500, moveDelay: 500, jiggleAngle: 15, jiggleCount: 5, jiggleDelay: 150 },
    servoType: '180-degree',
  };

  async getCalibration() {
    console.log('[MOCK] Getting calibration...');
    await this.delay(300);
    return { ...this.mockCalibration };
  }

  async setCalibration(settings: any) {
    console.log('[MOCK] Setting calibration:', settings);
    await this.delay(300);
    if (settings.slot1) Object.assign(this.mockCalibration.slot1, settings.slot1);
    if (settings.slot2) Object.assign(this.mockCalibration.slot2, settings.slot2);
    return { success: true };
  }

  async testRotate(params: {slot: number; homeAngle?: number; dispenseAngle?: number; holdTime?: number; moveDelay?: number}) {
    console.log('[MOCK] Test rotate:', params);
    await this.delay((params.moveDelay || 500) * 2 + (params.holdTime || 500));
    return { success: true, ...params };
  }

  async nudgeServo(params: {slot: number; angle: number; holdMs?: number}) {
    console.log('[MOCK] Nudge:', params);
    await this.delay(params.holdMs || 500);
    return { success: true, ...params };
  }
}

export default new MockDeviceService();
