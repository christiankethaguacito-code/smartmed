import HTTPService from './HTTPService';
import BLEService from './BLEService';
import {LoggerService} from './LoggerService';
import MockDeviceService, {MOCK_MODE, getMockMode} from './MockDeviceService';

export type ConnectionType = 'wifi' | 'bluetooth' | 'none';

class DeviceService {
  private wifiConnected: boolean = false;
  private bleConnected: boolean = false;
  private autoSyncInterval: NodeJS.Timeout | null = null;
  private initialized: boolean = false;

  constructor() {
    this.initialize();
  }

  private async initialize() {
    if (this.initialized) return;
    
    // Just refresh mock mode setting, don't auto-connect
    await this.refreshMockMode();
    
    this.initialized = true;
  }

  // Proxy method to use mock or real service (synchronous check)
  private useMock(): boolean {
    return MOCK_MODE();
  }

  // Async method to refresh mock mode from storage
  async refreshMockMode(): Promise<boolean> {
    return await getMockMode();
  }

  // Reconnect based on current mock mode
  async applyMockModeChange(): Promise<void> {
    // Disconnect current connections
    await this.disconnect();
    
    // Refresh mock mode from storage
    const isMock = await this.refreshMockMode();
    
    // Log mode change silently
    LoggerService.info('Mock mode changed', {
      mode: isMock ? 'MOCK' : 'REAL',
      source: 'DeviceService.applyMockModeChange'
    });
    
    // Auto-reconnect if we were previously connected
    if (isMock) {
      // In mock mode, auto-connect to mock device
      const connected = await this.connectViaWiFi();
      if (connected) {
        LoggerService.info('Auto-reconnected to mock device', {mode: 'MOCK'});
      }
    }
  }

  getConnectionType(): ConnectionType {
    if (this.useMock()) {
      return MockDeviceService.getConnectionType();
    }
    
    if (this.wifiConnected) {
      return 'wifi';
    } else if (this.bleConnected) {
      return 'bluetooth';
    }
    return 'none';
  }

  isWiFiConnected(): boolean {
    if (this.useMock()) {
      return MockDeviceService.isWiFiConnected();
    }
    return this.wifiConnected;
  }

  isBLEConnected(): boolean {
    if (this.useMock()) {
      return MockDeviceService.isBLEConnected();
    }
    return this.bleConnected;
  }

  async connectViaWiFi(): Promise<boolean> {
    if (this.useMock()) {
      LoggerService.info('[MOCK MODE] Connecting via WiFi...');
      return await MockDeviceService.connectViaWiFi();
    }
    
    try {
      // Disconnect Bluetooth first if connected (choice-based connection)
      if (this.bleConnected) {
        LoggerService.info('Disconnecting Bluetooth to switch to WiFi Direct');
        await this.disconnectBLE();
      }

      LoggerService.info('Attempting WiFi Direct connection...');
      const connected = await HTTPService.checkConnection();
      if (connected) {
        this.wifiConnected = true;
        LoggerService.success('WiFi Direct connection successful');
        return true;
      }
      LoggerService.warning('WiFi Direct connection failed');
      return false;
    } catch (error) {
      LoggerService.error('WiFi Direct connection error', {error: error instanceof Error ? error.message : error});
      return false;
    }
  }

  async getWiFiSignalStrength(): Promise<number> {
    if (this.useMock()) {
      return await MockDeviceService.getWiFiSignalStrength();
    }
    
    if (this.wifiConnected) {
      return await HTTPService.getSignalStrength();
    }
    return 0;
  }

  async scanBluetoothDevices(): Promise<any[]> {
    if (this.useMock()) {
      return await MockDeviceService.scanBluetoothDevices();
    }
    
    try {
      return await BLEService.scanDevices();
    } catch (error) {
      console.error('Bluetooth scan error:', error);
      return [];
    }
  }

  async connectViaBluetooth(deviceId?: string): Promise<boolean> {
    if (this.useMock()) {
      LoggerService.info('[MOCK MODE] Connecting via Bluetooth...', {deviceId});
      return await MockDeviceService.connectViaBluetooth(deviceId || 'mock-device');
    }
    
    try {
      // Disconnect WiFi first if connected (choice-based connection)
      if (this.wifiConnected) {
        LoggerService.info('Disconnecting WiFi Direct to switch to Bluetooth');
        await this.disconnectWiFi();
      }

      LoggerService.info('Attempting BLE connection...', {deviceId});
      const connected = await BLEService.connect(deviceId);
      if (connected) {
        this.bleConnected = true;
        LoggerService.success('BLE connection successful');
        
        // Set up disconnect handler
        BLEService.onDisconnect(() => {
          this.bleConnected = false;
          LoggerService.warning('BLE device disconnected');
        });
        
        return true;
      }
      return false;
    } catch (error) {
      LoggerService.error('BLE connection error', {error: error instanceof Error ? error.message : error});
      console.error('Bluetooth connection error:', error);
      return false;
    }
  }

  async disconnectWiFi() {
    if (this.useMock()) {
      await MockDeviceService.disconnectWiFi();
      return;
    }
    
    if (this.wifiConnected) {
      this.wifiConnected = false;
      LoggerService.info('WiFi Direct disconnected');
    }
  }

  async disconnectBLE() {
    if (this.useMock()) {
      await MockDeviceService.disconnectBLE();
      return;
    }
    
    if (this.bleConnected) {
      await BLEService.disconnect();
      this.bleConnected = false;
      LoggerService.info('BLE disconnected');
    }
  }

  async disconnect() {
    const hadWifi = this.wifiConnected;
    const hadBLE = this.bleConnected;
    
    await this.disconnectBLE();
    await this.disconnectWiFi();
    
    if (hadWifi || hadBLE) {
      LoggerService.info('Device disconnected');
    }
  }

  async getStatus(forceRefresh: boolean = false) {
    if (this.useMock()) {
      return await MockDeviceService.getStatus();
    }
    
    if (this.wifiConnected) {
      return await HTTPService.getStatus(forceRefresh);
    } else if (this.bleConnected) {
      return await BLEService.getStatus();
    }
    
    // Log silently and return empty status instead of throwing
    LoggerService.warning('getStatus called without active connection');
    return {
      connected: false,
      compartments: [],
      lastDispensed: null,
    };
  }

  async getSchedules() {
    if (this.useMock()) {
      return await MockDeviceService.getSchedules();
    }
    
    if (this.wifiConnected) {
      return await HTTPService.getSchedules();
    } else if (this.bleConnected) {
      throw new Error('Schedules only available via WiFi Direct. Please connect via WiFi.');
    }
    throw new Error('Not connected to device');
  }

  async addSchedule(schedule: {
    hour: number;
    minute: number;
    interval: number;
    name: string;
    slot: number;
  }) {
    if (this.useMock()) {
      return await MockDeviceService.addSchedule({...schedule, enabled: true, pillCount: 1});
    }
    
    if (this.wifiConnected) {
      return await HTTPService.addSchedule(schedule);
    } else if (this.bleConnected) {
      // BLE can add schedules but with limited functionality
      return await BLEService.addSchedule(schedule);
    }
    throw new Error('Not connected to device');
  }

  async clearSchedules() {
    if (this.useMock()) {
      return await MockDeviceService.clearSchedules();
    }
    
    if (this.wifiConnected) {
      return await HTTPService.clearSchedules();
    } else if (this.bleConnected) {
      throw new Error('Clear schedules only available via WiFi Direct. Please connect via WiFi.');
    }
    throw new Error('Not connected to device');
  }

  async manualDispense(slot: number = 1) {
    if (this.useMock()) {
      return await MockDeviceService.dispense(slot);
    }
    
    if (this.wifiConnected) {
      return await HTTPService.manualDispense(slot);
    } else if (this.bleConnected) {
      return await BLEService.manualDispense(slot);
    }
    throw new Error('Not connected to device');
  }

  async testDevice(component: 'alarm' | 'servo') {
    if (this.useMock()) {
      if (component === 'alarm') {
        return await MockDeviceService.testAlarm();
      } else {
        return await MockDeviceService.testMotor();
      }
    }
    
    if (this.wifiConnected) {
      return await HTTPService.testDevice(component);
    } else if (this.bleConnected) {
      throw new Error('Device testing only available via WiFi Direct. Please connect via WiFi.');
    }
    throw new Error('Not connected to device');
  }

  async getBatteryStatus() {
    if (this.useMock()) {
      return await MockDeviceService.getBatteryStatus();
    }
    
    if (this.wifiConnected) {
      return await HTTPService.getBatteryStatus();
    } else if (this.bleConnected) {
      throw new Error('Battery status only available via WiFi Direct. Please connect via WiFi.');
    }
    throw new Error('Not connected to device');
  }

  async getDeviceInfo() {
    if (this.useMock()) {
      return await MockDeviceService.getDeviceInfo();
    }
    
    if (this.wifiConnected) {
      return await HTTPService.getDeviceInfo();
    } else if (this.bleConnected) {
      throw new Error('Device info only available via WiFi Direct. Please connect via WiFi.');
    }
    throw new Error('Not connected to device');
  }

  async checkFirmwareUpdate(): Promise<boolean> {
    if (this.useMock()) {
      return await MockDeviceService.checkFirmwareUpdate();
    }
    
    if (this.wifiConnected) {
      return await HTTPService.checkFirmwareUpdate();
    } else if (this.bleConnected) {
      throw new Error('Firmware updates only available via WiFi Direct. Please connect via WiFi.');
    }
    throw new Error('Not connected to device');
  }

  async deleteSchedule(id: number) {
    if (this.useMock()) {
      return await MockDeviceService.deleteSchedule(id);
    }
    
    if (this.wifiConnected) {
      return await HTTPService.deleteSchedule(id);
    } else if (this.bleConnected) {
      throw new Error('Delete schedule only available via WiFi Direct. Please connect via WiFi.');
    }
    throw new Error('Not connected to device');
  }

  async toggleSchedule(id: number, enabled: boolean) {
    if (this.useMock()) {
      return await MockDeviceService.toggleSchedule(id, enabled);
    }
    
    if (this.wifiConnected) {
      return await HTTPService.toggleSchedule(id, enabled);
    } else if (this.bleConnected) {
      return await BLEService.toggleSchedule(id, enabled);
    }
    throw new Error('Not connected to device');
  }

  enableAutoSync() {
    if (this.wifiConnected && !this.autoSyncInterval) {
      LoggerService.info('Auto-sync enabled (30 second interval)');
      this.autoSyncInterval = setInterval(async () => {
        try {
          await this.getStatus();
        } catch (error) {
          LoggerService.error('Auto-sync error', {error: error instanceof Error ? error.message : error});
        }
      }, 30000); // Sync every 30 seconds
    } else if (!this.wifiConnected) {
      LoggerService.warning('Auto-sync requires WiFi Direct connection');
    }
  }

  disableAutoSync() {
    if (this.autoSyncInterval) {
      clearInterval(this.autoSyncInterval);
      this.autoSyncInterval = null;
      LoggerService.info('Auto-sync disabled');
    }
  }

  async exportDiagnosticLogs() {
    if (this.wifiConnected) {
      return await HTTPService.getDiagnosticLogs();
    } else if (this.bleConnected) {
      throw new Error('Diagnostic logs only available via WiFi Direct. Please connect via WiFi.');
    }
    throw new Error('Not connected to device');
  }

  // Servo calibration methods
  async getCalibration() {
    if (this.useMock()) {
      return await MockDeviceService.getCalibration();
    }
    if (this.wifiConnected) {
      return await HTTPService.getCalibration();
    }
    throw new Error('Calibration requires WiFi Direct connection');
  }

  // TOF Sensor re-init
  async reinitSensor() {
    if (this.useMock()) {
      return { success: true, sensorReady: true, message: 'Mock sensor re-initialized', distance: 42 };
    }
    if (this.wifiConnected) {
      return await HTTPService.reinitSensor();
    }
    throw new Error('Sensor re-init requires WiFi Direct connection');
  }

  async setCalibration(settings: any) {
    if (this.useMock()) {
      return await MockDeviceService.setCalibration(settings);
    }
    if (this.wifiConnected) {
      return await HTTPService.setCalibration(settings);
    }
    throw new Error('Calibration requires WiFi Direct connection');
  }

  async testRotate(params: {slot: number; homeAngle?: number; dispenseAngle?: number; holdTime?: number; moveDelay?: number}) {
    if (this.useMock()) {
      return await MockDeviceService.testRotate(params);
    }
    if (this.wifiConnected) {
      return await HTTPService.testRotate(params);
    }
    throw new Error('Test rotate requires WiFi Direct connection');
  }

  async nudgeServo(params: {slot: number; angle: number; holdMs?: number}) {
    if (this.useMock()) {
      return await MockDeviceService.nudgeServo(params);
    }
    if (this.wifiConnected) {
      return await HTTPService.nudgeServo(params);
    }
    throw new Error('Nudge requires WiFi Direct connection');
  }

  isConnected(): boolean {
    if (this.useMock()) {
      return MockDeviceService.isWiFiConnected() || MockDeviceService.isBLEConnected();
    }
    return this.wifiConnected || this.bleConnected;
  }

  // Get feature availability based on current connection
  getFeatureAvailability() {
    if (this.useMock()) {
      return MockDeviceService.getFeatureAvailability();
    }
    
    return {
      manualDispense: this.wifiConnected || this.bleConnected,
      getSchedules: this.wifiConnected,
      addSchedule: this.wifiConnected || this.bleConnected,
      toggleSchedule: this.wifiConnected || this.bleConnected,
      deleteSchedule: this.wifiConnected,
      clearSchedules: this.wifiConnected,
      batteryStatus: this.wifiConnected,
      deviceInfo: this.wifiConnected,
      firmwareUpdate: this.wifiConnected,
      deviceTesting: this.wifiConnected,
      autoSync: this.wifiConnected,
      diagnosticLogs: this.wifiConnected,
    };
  }

  // Helper to get connection status message
  getConnectionMessage(): string {
    if (this.wifiConnected) {
      return 'Connected via WiFi Direct - Full features available';
    } else if (this.bleConnected) {
      return 'Connected via Bluetooth - Basic features available';
    }
    return 'Not connected';
  }
}

export default new DeviceService();
