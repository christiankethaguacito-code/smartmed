import {BleManager, Device, Characteristic} from 'react-native-ble-plx';
import {BLE_CONFIG} from '../config/config';
import {PermissionsAndroid, Platform} from 'react-native';

class BLEService {
  private manager: BleManager;
  private device: Device | null = null;
  private characteristic: Characteristic | null = null;

  constructor() {
    this.manager = new BleManager();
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

  async scanForDevice(): Promise<Device | null> {
    const hasPermissions = await this.requestPermissions();
    if (!hasPermissions) {
      throw new Error('Bluetooth permissions not granted');
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.manager.stopDeviceScan();
        reject(new Error('Scan timeout'));
      }, BLE_CONFIG.SCAN_TIMEOUT);

      this.manager.startDeviceScan(null, null, (error, device) => {
        if (error) {
          clearTimeout(timeout);
          this.manager.stopDeviceScan();
          reject(error);
          return;
        }

        if (device?.name === BLE_CONFIG.DEVICE_NAME) {
          clearTimeout(timeout);
          this.manager.stopDeviceScan();
          resolve(device);
        }
      });
    });
  }

  async connect(): Promise<boolean> {
    try {
      const device = await this.scanForDevice();
      if (!device) {
        return false;
      }

      this.device = await device.connect();
      await this.device.discoverAllServicesAndCharacteristics();

      const characteristics = await this.device.characteristicsForService(
        BLE_CONFIG.SERVICE_UUID,
      );

      this.characteristic = characteristics.find(
        c => c.uuid === BLE_CONFIG.CHARACTERISTIC_UUID,
      ) || null;

      return this.characteristic !== null;
    } catch (error) {
      console.error('BLE connection error:', error);
      return false;
    }
  }

  async disconnect() {
    if (this.device) {
      await this.device.cancelConnection();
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
    
    await this.characteristic.writeWithResponse(base64Data);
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
  }) {
    await this.sendCommand({
      action: 'addSchedule',
      ...schedule,
    });
  }

  async manualDispense() {
    await this.sendCommand({action: 'dispense'});
  }

  isConnected(): boolean {
    return this.device !== null && this.characteristic !== null;
  }

  onDisconnect(callback: () => void) {
    if (this.device) {
      this.device.onDisconnected(() => {
        this.device = null;
        this.characteristic = null;
        callback();
      });
    }
  }
}

export default new BLEService();
