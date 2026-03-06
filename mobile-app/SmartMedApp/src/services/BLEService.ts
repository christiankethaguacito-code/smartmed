import {BleManager, Device, Characteristic, State} from 'react-native-ble-plx';
import {BLE_CONFIG} from '../config/config';
import {PermissionsAndroid, Platform, AppState, AppStateStatus} from 'react-native';
import {LoggerService} from './LoggerService';

class BLEService {
  private manager: BleManager;
  private device: Device | null = null;
  private characteristic: Characteristic | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private isReconnecting = false;
  private disconnectCallback: (() => void) | null = null;
  private appStateSubscription: any = null;

  constructor() {
    this.manager = new BleManager();
    this.setupAppStateListener();
    this.setupBluetoothStateMonitor();
  }

  private setupAppStateListener() {
    this.appStateSubscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && this.device) {
        // App came to foreground, check connection
        this.checkConnectionHealth();
      }
    });
  }

  private setupBluetoothStateMonitor() {
    this.manager.onStateChange((state: State) => {
      LoggerService.info('Bluetooth state changed', {state});
      if (state === 'PoweredOn' && this.reconnectAttempts > 0) {
        // Bluetooth turned back on, attempt reconnect
        this.attemptReconnect();
      }
    }, true);
  }

  private async checkConnectionHealth() {
    if (!this.device) return;
    
    try {
      const isConnected = await this.device.isConnected();
      if (!isConnected) {
        LoggerService.warning('BLE connection lost, attempting reconnect');
        this.attemptReconnect();
      }
    } catch (error) {
      LoggerService.error('Failed to check BLE connection health', {error});
    }
  }

  private async attemptReconnect() {
    if (this.isReconnecting || !this.device) return;
    
    this.isReconnecting = true;
    LoggerService.info('Attempting BLE reconnection', {attempt: this.reconnectAttempts + 1});

    try {
      const deviceId = this.device.id;
      await this.disconnect();
      
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        const success = await this.connect(deviceId);
        
        if (success) {
          LoggerService.success('BLE reconnection successful');
          this.reconnectAttempts = 0;
        } else {
          // Schedule retry with exponential backoff
          const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
          this.reconnectTimer = setTimeout(() => this.attemptReconnect(), delay);
        }
      } else {
        LoggerService.error('Max BLE reconnection attempts reached');
        this.reconnectAttempts = 0;
        if (this.disconnectCallback) {
          this.disconnectCallback();
        }
      }
    } catch (error) {
      LoggerService.error('BLE reconnection failed', {error});
    } finally {
      this.isReconnecting = false;
    }
  }

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);

      return (
        granted['android.permission.BLUETOOTH_SCAN'] === 'granted' &&
        granted['android.permission.BLUETOOTH_CONNECT'] === 'granted' &&
        granted['android.permission.ACCESS_FINE_LOCATION'] === 'granted'
      );
    }
    return true;
  }

  async scanDevices(): Promise<any[]> {
    const hasPermissions = await this.requestPermissions();
    if (!hasPermissions) {
      throw new Error('Bluetooth permissions not granted');
    }

    // Check Bluetooth state first
    const state = await this.manager.state();
    if (state !== 'PoweredOn') {
      throw new Error('Bluetooth is not enabled');
    }

    LoggerService.info('Starting BLE device scan for ESP32...');
    
    return new Promise((resolve, reject) => {
      const devices: Map<string, any> = new Map(); // Use Map to deduplicate
      const patterns = BLE_CONFIG.DEVICE_NAME_PATTERNS || [BLE_CONFIG.DEVICE_NAME];
      
      const timeout = setTimeout(() => {
        this.manager.stopDeviceScan();
        const foundDevices = Array.from(devices.values());
        LoggerService.info(`BLE scan completed. Found ${foundDevices.length} devices`);
        resolve(foundDevices);
      }, BLE_CONFIG.SCAN_TIMEOUT);

      this.manager.startDeviceScan(
        [BLE_CONFIG.SERVICE_UUID], // Filter by service UUID for faster discovery
        {allowDuplicates: false, scanMode: 1}, // scanMode: 1 = Low latency
        (error, device) => {
          if (error) {
            clearTimeout(timeout);
            this.manager.stopDeviceScan();
            LoggerService.error('BLE scan error', {error: error.message});
            reject(error);
            return;
          }

          if (device && device.name) {
            // Check if device name matches any pattern
            const nameMatches = patterns.some(pattern => 
              device.name?.toLowerCase().includes(pattern.toLowerCase())
            );
            
            if (nameMatches) {
              LoggerService.info('ESP32 device found', {
                name: device.name,
                id: device.id,
                rssi: device.rssi,
              });
              
              devices.set(device.id, {
                id: device.id,
                name: device.name,
                rssi: device.rssi,
              });
            }
          }
        }
      );
    });
  }

  async scanForDevice(): Promise<Device | null> {
    const hasPermissions = await this.requestPermissions();
    if (!hasPermissions) {
      throw new Error('Bluetooth permissions not granted');
    }

    LoggerService.info('Scanning for specific ESP32 device...');
    const patterns = BLE_CONFIG.DEVICE_NAME_PATTERNS || [BLE_CONFIG.DEVICE_NAME];
    
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.manager.stopDeviceScan();
        LoggerService.warning('ESP32 device scan timeout');
        reject(new Error('Scan timeout - ESP32 device not found'));
      }, BLE_CONFIG.SCAN_TIMEOUT);

      this.manager.startDeviceScan(
        [BLE_CONFIG.SERVICE_UUID],
        {allowDuplicates: false, scanMode: 1},
        (error, device) => {
          if (error) {
            clearTimeout(timeout);
            this.manager.stopDeviceScan();
            reject(error);
            return;
          }

          if (device?.name) {
            const nameMatches = patterns.some(pattern => 
              device.name?.toLowerCase().includes(pattern.toLowerCase())
            );
            
            if (nameMatches) {
              clearTimeout(timeout);
              this.manager.stopDeviceScan();
              LoggerService.success('ESP32 device found', {name: device.name, id: device.id});
              resolve(device);
            }
          }
        }
      );
    });
  }

  async connect(deviceId?: string): Promise<boolean> {
    try {
      LoggerService.info('Starting BLE connection...', {deviceId});
      
      // Clear any pending reconnect timers
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }

      let device: Device | null;
      
      if (deviceId) {
        // Connect to specific device by ID
        LoggerService.info('Connecting to specific BLE device', {deviceId});
        const state = await this.manager.state();
        if (state !== 'PoweredOn') {
          LoggerService.warning('Bluetooth is not powered on');
          throw new Error('Bluetooth is not powered on');
        }
        
        // Try to connect directly if device was previously discovered
        try {
          device = await this.manager.connectToDevice(deviceId, {
            timeout: 10000,
            autoConnect: false, // Use direct connection for better performance
          });
        } catch (connectError) {
          LoggerService.warning('Direct connect failed, trying device lookup', {error: connectError});
          const devices = await this.manager.devices([deviceId]);
          device = devices[0] || null;
          if (!device) {
            throw new Error('Device not found');
          }
          device = await device.connect({timeout: 10000});
        }
      } else {
        // Scan and connect to first found device
        LoggerService.info('Scanning for SmartMed device...');
        device = await this.scanForDevice();
      }
      
      if (!device) {
        LoggerService.warning('BLE connection failed - no device found');
        return false;
      }

      this.device = device;

      // Setup disconnect listener for auto-reconnect
      this.device.onDisconnected((error, disconnectedDevice) => {
        LoggerService.warning('BLE device disconnected', {error});
        this.device = null;
        this.characteristic = null;
        
        // Attempt auto-reconnect if not manually disconnected
        if (error && disconnectedDevice) {
          this.attemptReconnect();
        } else if (this.disconnectCallback) {
          this.disconnectCallback();
        }
      });

      // Discover services with retry
      let retries = 3;
      while (retries > 0) {
        try {
          await this.device.discoverAllServicesAndCharacteristics();
          break;
        } catch (discoverError) {
          retries--;
          if (retries === 0) throw discoverError;
          LoggerService.warning('Service discovery failed, retrying...', {retriesLeft: retries});
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      const characteristics = await this.device.characteristicsForService(
        BLE_CONFIG.SERVICE_UUID,
      );

      this.characteristic = characteristics.find(
        c => c.uuid === BLE_CONFIG.CHARACTERISTIC_UUID,
      ) || null;

      if (this.characteristic !== null) {
        LoggerService.success('BLE connection established', {deviceName: this.device.name});
        this.reconnectAttempts = 0; // Reset reconnect counter
      } else {
        LoggerService.error('BLE characteristic not found');
      }

      return this.characteristic !== null;
    } catch (error) {
      LoggerService.error('BLE connection failed', {error: error instanceof Error ? error.message : error});
      console.error('BLE connection error:', error);
      return false;
    }
  }

  async disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    
    this.reconnectAttempts = 0;
    this.isReconnecting = false;
    
    if (this.device) {
      try {
        await this.device.cancelConnection();
      } catch (error) {
        LoggerService.warning('Error during BLE disconnect', {error});
      }
      this.device = null;
      this.characteristic = null;
    }
  }

  async sendCommand(command: object): Promise<void> {
    if (!this.characteristic) {
      throw new Error('Not connected to device');
    }

    const data = JSON.stringify(command);
    const base64Data = Buffer.from(data).toString('base64');
    
    try {
      await this.characteristic.writeWithResponse(base64Data);
    } catch (error) {
      LoggerService.error('BLE command send failed', {error, command});
      throw error;
    }
  }

  /**
   * Start monitoring BLE connection health with keep-alive
   */
  private startConnectionMonitoring(): void {
    if (BLE_CONFIG.KEEP_ALIVE_INTERVAL && this.device) {
      const interval = setInterval(async () => {
        if (!this.device) {
          clearInterval(interval);
          return;
        }
        
        try {
          const isConnected = await this.device.isConnected();
          if (!isConnected) {
            LoggerService.warning('BLE connection lost during health check');
            clearInterval(interval);
            if (BLE_CONFIG.AUTO_RECONNECT) {
              this.attemptReconnect();
            }
          }
        } catch (error) {
          LoggerService.error('BLE health check failed', {error});
        }
      }, BLE_CONFIG.KEEP_ALIVE_INTERVAL);
    }
  }

  async getStatus() {
    await this.sendCommand({action: 'getStatus'});
    
    if (!this.characteristic) {
      throw new Error('Not connected');
    }

    const response = await this.characteristic.read();
    const data = Buffer.from(response.value!, 'base64').toString('utf-8');
    return JSON.parse(data);
  }

  async addSchedule(schedule: {
    hour: number;
    minute: number;
    interval: number;
    name: string;
    slot?: number;
  }) {
    await this.sendCommand({
      action: 'addSchedule',
      ...schedule,
      slot: schedule.slot || 1,
    });
  }

  async manualDispense(slot: number = 1) {
    await this.sendCommand({action: 'dispense', slot});
  }

  async toggleSchedule(id: number, enabled: boolean) {
    await this.sendCommand({
      action: 'toggleSchedule',
      id,
      enabled,
    });
  }

  isConnected(): boolean {
    return this.device !== null && this.characteristic !== null;
  }

  onDisconnect(callback: () => void) {
    this.disconnectCallback = callback;
  }

  cleanup() {
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    this.disconnect();
    this.manager.destroy();
  }
}

export default new BLEService();
